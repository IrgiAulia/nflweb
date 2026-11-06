/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Harness uji untuk apps-script/Code.gs: menjalankan source ASLI di sandbox `vm` dengan layanan Google
 * (Spreadsheet, Drive, Docs, Mail, Properties, Cache, Lock, Utilities, UrlFetch) diganti tiruan di memori.
 * Tiruan sengaja meniru perilaku penting layanan asli yang pernah menjebak:
 *  - byte hasil base64Decode/HMAC/digest BERTANDA (−128..127), seperti Java byte[]
 *  - sel berformat bukan teks mengubah "0812…" jadi angka dan "=…" jadi rumus; format '@' menjaganya sebagai teks
 *  - sheet baru hanya 26 kolom × 1000 baris; menulis di luar batas melempar error
 *  - LockService tidak boleh dimasuki ulang (deadlock di produksi)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

// Berkas ini juga dijalankan langsung oleh Node (tests/e2e/mock-apps-script.mjs) → hanya sintaks TS yang bisa "di-strip".
const CODE_PATH = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../apps-script/Code.gs');
export const GAS_SOURCE = fs.readFileSync(CODE_PATH, 'utf8');

const signed = (buf: Buffer | Uint8Array): number[] => Array.from(buf, (b) => (b << 24) >> 24);
const unsigned = (arr: ArrayLike<number> | string): Buffer => (typeof arr === 'string' ? Buffer.from(arr, 'utf8') : Buffer.from(Array.from(arr, (b) => b & 0xff)));

interface Cell {
  v: unknown;
  fmt: string;
  formula: boolean;
}

class MockSheet {
  grid: Cell[][] = [];
  maxRows = 1000;
  maxCols = 26;
  name: string;
  constructor(name: string) {
    this.name = name;
  }

  cell(r: number, c: number): Cell {
    while (this.grid.length < r) this.grid.push([]);
    const row = this.grid[r - 1];
    while (row.length < c) row.push({ v: '', fmt: 'General', formula: false });
    return row[c - 1];
  }
  write(r: number, c: number, val: unknown) {
    if (r < 1 || c < 1 || r > this.maxRows || c > this.maxCols) throw new Error('Koordinat range di luar dimensi sheet');
    const cell = this.cell(r, c);
    if (typeof val === 'string' && cell.fmt !== '@') {
      if (/^[=+\-@]/.test(val) && Number.isNaN(Number(val))) {
        cell.formula = true;
        cell.v = val;
        return;
      }
      if (val.trim() !== '' && !Number.isNaN(Number(val))) {
        cell.v = Number(val);
        return;
      }
    }
    cell.v = val === null || val === undefined ? '' : val;
  }
  getLastRow() {
    for (let r = this.grid.length; r >= 1; r--) if ((this.grid[r - 1] ?? []).some((c) => c.v !== '')) return r;
    return 0;
  }
  getName() {
    return this.name;
  }
  getMaxRows() {
    return this.maxRows;
  }
  getMaxColumns() {
    return this.maxCols;
  }
  insertRowsAfter(_after: number, n: number) {
    this.maxRows += n;
  }
  insertColumnsAfter(_after: number, n: number) {
    this.maxCols += n;
  }
  deleteRow(r: number) {
    this.grid.splice(r - 1, 1);
  }
  getRange(row: number, col: number, nr = 1, nc = 1) {
    if (row < 1 || col < 1 || row + nr - 1 > this.maxRows || col + nc - 1 > this.maxCols) throw new Error('Koordinat range di luar dimensi sheet');
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const sh = this;
    const dims = (v: unknown[][]) => {
      if (v.length !== nr || v.some((r) => r.length !== nc)) throw new Error('Dimensi data tidak sama dengan range');
    };
    return {
      getRow: () => row,
      getColumn: () => col,
      getLastRow: () => row + nr - 1,
      getLastColumn: () => col + nc - 1,
      getSheet: () => sh,
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => sh.cell(row + i, col + j).v)),
      setValues(vals: unknown[][]) {
        dims(vals);
        vals.forEach((rr, i) => rr.forEach((v, j) => sh.write(row + i, col + j, v)));
      },
      setValue: (v: unknown) => sh.write(row, col, v),
      setNumberFormats(f: string[][]) {
        dims(f);
        f.forEach((rr, i) => rr.forEach((fmt, j) => (sh.cell(row + i, col + j).fmt = fmt)));
      },
      setNumberFormat(fmt: string) {
        for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) sh.cell(row + i, col + j).fmt = fmt;
      },
    };
  }
}

export interface Sent {
  to: string;
  subject: string;
  body: string;
  htmlBody: string;
  name?: string;
  replyTo?: string;
}

export interface GasOptions {
  props?: Record<string, string>;
  /** Isi header baris 1 (default true). */
  header?: boolean;
}

const rand = (n: number) => crypto.randomBytes(n).toString('base64url').replace(/[^A-Za-z0-9]/g, 'x').slice(0, n);

export function createGas(opts: GasOptions = {}) {
  const clock = { now: Date.parse('2026-11-10T03:00:00.000Z') };
  class FakeDate extends Date {
    constructor(...args: any[]) {
      if (args.length === 0) super(clock.now);
      else super(...(args as [any]));
    }
    static now() {
      return clock.now;
    }
  }

  const logs: { level: string; msg: string }[] = [];
  const props = new Map<string, string>(
    Object.entries({
      AUTH_SECRET: 'unit-test-auth-secret-0123456789abcdef',
      PANITIA_TOKEN: 'panitia-token-0123456789abcdef',
      ROOT_FOLDER_ID: 'ROOTFOLDERID0000000001',
      SITE_URL: 'https://nflugm.com',
      RECAPTCHA_SECRET: 'recaptcha-secret',
      WHATSAPP_GROUP_URL: 'https://chat.whatsapp.com/abc',
      ...opts.props,
    }),
  );
  for (const [k, v] of Object.entries(opts.props ?? {})) if (v === '') props.delete(k);

  const cache = new Map<string, { v: string; exp: number }>();
  const outbox: Sent[] = [];
  const fetches: { url: string; payload: any }[] = [];
  const state = {
    mailQuota: 100,
    lockHeld: false,
    fetchHandler: (_url: string, payload: any): any => ({ success: true, score: 0.9, action: 'register', hostname: 'nflugm.com', _payload: payload }),
    failCreateFolder: false,
    failDocs: false,
  };

  const sheet = new MockSheet(props.get('SHEET_TAB') ?? 'Pendaftar');
  const sheets = new Map<string, MockSheet>([[sheet.name, sheet]]);

  // Drive & Docs
  const folders = new Map<string, { id: string; name: string; files: string[] }>();
  const files = new Map<string, { id: string; name: string; mime: string; bytes: Buffer; parent?: string }>();
  const docs = new Map<string, { id: string; name: string; paras: { text: string; heading?: string }[] }>();
  folders.set('ROOTFOLDERID0000000001', { id: 'ROOTFOLDERID0000000001', name: 'root', files: [] });
  const newId = () => 'X' + rand(24);
  const folderObj = (f: { id: string; name: string; files: string[] }): any => ({
    getId: () => f.id,
    getName: () => f.name,
    getUrl: () => `https://drive.google.com/drive/folders/${f.id}`,
    createFolder(name: string) {
      if (state.failCreateFolder) throw new Error('Service error: Drive');
      const id = newId();
      const nf = { id, name, files: [] };
      folders.set(id, nf);
      return folderObj(nf);
    },
    createFile(blob: any) {
      const id = newId();
      files.set(id, { id, name: blob.getName(), mime: blob.getContentType(), bytes: unsigned(blob.getBytes()), parent: f.id });
      f.files.push(id);
      return fileObj(files.get(id)!);
    },
  });
  const fileObj = (f: { id: string; name: string; mime: string; bytes: Buffer; parent?: string }): any => ({
    getId: () => f.id,
    getName: () => f.name,
    getUrl: () => `https://drive.google.com/file/d/${f.id}/view`,
    getBlob: () => blobObj(signed(f.bytes), f.mime, f.name),
    moveTo(folder: any) {
      f.parent = folder.getId();
      folders.get(folder.getId())!.files.push(f.id);
      return this;
    },
  });
  const blobObj = (bytes: number[], mime?: string, name?: string): any => ({
    getBytes: () => bytes,
    getContentType: () => mime ?? 'application/octet-stream',
    getName: () => name ?? 'blob',
    getDataAsString: (cs?: string) => unsigned(bytes).toString((cs ?? 'UTF-8').toLowerCase() === 'utf-8' ? 'utf8' : 'latin1'),
  });

  const sandbox: any = {
    console: {
      log: (...a: unknown[]) => logs.push({ level: 'log', msg: a.join(' ') }),
      warn: (...a: unknown[]) => logs.push({ level: 'warn', msg: a.join(' ') }),
      error: (...a: unknown[]) => logs.push({ level: 'error', msg: a.join(' ') }),
    },
    Date: FakeDate,
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput: (s: string) => ({ getContent: () => s, setMimeType() { return this; } }),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => (props.has(k) ? props.get(k)! : null),
        setProperty: (k: string, v: string) => void props.set(k, String(v)),
        deleteProperty: (k: string) => void props.delete(k),
        getKeys: () => [...props.keys()],
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get(k: string) {
          const e = cache.get(k);
          if (!e) return null;
          if (e.exp <= clock.now) {
            cache.delete(k);
            return null;
          }
          return e.v;
        },
        put: (k: string, v: string, secs = 600) => void cache.set(k, { v: String(v), exp: clock.now + secs * 1000 }),
        remove: (k: string) => void cache.delete(k),
      }),
    },
    LockService: {
      getScriptLock: () => ({
        waitLock() {
          if (state.lockHeld) throw new Error('Lock sudah dipegang (masuk ulang = deadlock di produksi)');
          state.lockHeld = true;
        },
        releaseLock() {
          state.lockHeld = false;
        },
      }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF-8' },
      sleep: () => undefined,
      getUuid: () => crypto.randomUUID(),
      computeDigest: (_algo: string, value: string | number[]) => signed(crypto.createHash('sha256').update(unsigned(value)).digest()),
      computeHmacSha256Signature: (value: string, key: string) => signed(crypto.createHmac('sha256', key).update(value, 'utf8').digest()),
      base64Encode: (b: number[] | string) => unsigned(b).toString('base64'),
      base64EncodeWebSafe: (b: number[] | string) => unsigned(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64Decode: (s: string) => signed(Buffer.from(s, 'base64')),
      base64DecodeWebSafe: (s: string) => {
        if (s.length % 4 !== 0) throw new Error('base64 websafe tanpa padding ditolak (mirip perilaku asli yang ketat)');
        return signed(Buffer.from(s, 'base64url'));
      },
      newBlob: (data: number[] | string, mime?: string, name?: string) => blobObj(signed(unsigned(data)), mime, name),
      formatDate(d: Date, _tz: string, fmt: string) {
        const t = new Date(d.getTime() + 7 * 3600 * 1000); // Asia/Jakarta = UTC+7 tanpa DST
        const p = (n: number, w = 2) => String(n).padStart(w, '0');
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
        return fmt
          .replace('yyyy', p(t.getUTCFullYear(), 4))
          .replace('MMM', months[t.getUTCMonth()])
          .replace('MM', p(t.getUTCMonth() + 1))
          .replace('dd', p(t.getUTCDate()))
          .replace(/\bd\b/, String(t.getUTCDate()))
          .replace('HH', p(t.getUTCHours()))
          .replace('mm', p(t.getUTCMinutes()));
      },
    },
    SpreadsheetApp: {
      getActive: () => ({
        getUrl: () => 'https://docs.google.com/spreadsheets/d/SHEET123/edit',
        getSheetByName: (n: string) => sheets.get(n) ?? null,
        insertSheet(n: string) {
          const s = new MockSheet(n);
          sheets.set(n, s);
          return s;
        },
      }),
    },
    DriveApp: {
      getFolderById(id: string) {
        const f = folders.get(id);
        if (!f) throw new Error(`Tidak dapat menemukan folder: ${id}`);
        return folderObj(f);
      },
      getFileById(id: string) {
        const f = files.get(id);
        if (f) return fileObj(f);
        const d = docs.get(id);
        if (d) {
          const stub = { id, name: d.name, mime: 'application/vnd.google-apps.document', bytes: Buffer.alloc(0) } as any;
          files.set(id, stub);
          return fileObj(stub);
        }
        throw new Error(`Tidak dapat menemukan berkas: ${id}`);
      },
    },
    DocumentApp: {
      ParagraphHeading: { TITLE: 'TITLE', HEADING2: 'HEADING2' },
      create(name: string) {
        if (state.failDocs) throw new Error('Service error: Docs');
        const id = newId();
        const d = { id, name, paras: [{ text: '' }] as { text: string; heading?: string }[] };
        docs.set(id, d);
        return docObj(d);
      },
      openById(id: string) {
        if (state.failDocs) throw new Error('Service error: Docs');
        const d = docs.get(id);
        if (!d) throw new Error(`Dokumen tidak ditemukan: ${id}`);
        return docObj(d);
      },
    },
    MailApp: {
      getRemainingDailyQuota: () => state.mailQuota,
      sendEmail(o: Sent) {
        if (state.mailQuota < 1) throw new Error('Kuota email habis');
        outbox.push({ ...o });
        state.mailQuota--;
      },
    },
    UrlFetchApp: {
      fetch(url: string, o: any) {
        fetches.push({ url, payload: o?.payload });
        const out = state.fetchHandler(url, o?.payload);
        return { getResponseCode: () => 200, getContentText: () => JSON.stringify(out) };
      },
    },
    Session: { getActiveUser: () => ({ getEmail: () => 'editor@example.com' }) },
  };

  const docObj = (d: { id: string; name: string; paras: { text: string; heading?: string }[] }): any => ({
    getId: () => d.id,
    getUrl: () => `https://docs.google.com/document/d/${d.id}/edit`,
    saveAndClose: () => undefined,
    getBody: () => ({
      clear() {
        d.paras = [{ text: '' }];
        return this;
      },
      appendParagraph(text: string) {
        const p = { text, heading: undefined as string | undefined };
        // paragraf kosong awal ikut terhapus saat paragraf pertama ditambahkan (mirip Docs)
        if (d.paras.length === 1 && d.paras[0].text === '') d.paras = [];
        d.paras.push(p);
        return { setHeading(h: string) { p.heading = h; return this; } };
      },
      getParagraphs: () => d.paras.map((p) => ({ getText: () => p.text })),
    }),
  });

  const ctx = vm.createContext(sandbox);
  new vm.Script(GAS_SOURCE, { filename: 'Code.gs' }).runInContext(ctx);

  if (opts.header !== false) {
    const headers = (ctx.COLUMNS as [string, string][]).map((c) => c[1]);
    sheet.maxCols = headers.length; // sementara, agar header bisa ditulis
    headers.forEach((h, i) => sheet.write(1, i + 1, h));
    sheet.maxCols = 26; // seperti sheet baru: ensureGrid_ di Code.gs harus melebarkannya
  }

  /** Panggil doPost seperti Web App: POST text/plain berisi JSON. */
  function raw(contents: string): any {
    const out = ctx.doPost({ postData: { contents, type: 'text/plain' } });
    return JSON.parse(out.getContent());
  }
  function call(action: string, payload: Record<string, unknown> = {}, session?: string): any {
    return raw(JSON.stringify({ action, payload, session }));
  }
  function login(name = 'Reviewer Satu'): string {
    const res = call('panitiaLogin', { token: props.get('PANITIA_TOKEN'), name });
    if (!res.ok) throw new Error('login gagal: ' + JSON.stringify(res));
    return res.data.session;
  }
  function rows(): Record<string, any>[] {
    const keys = (ctx.COLUMNS as [string, string][]).map((c) => c[0]);
    const out: Record<string, any>[] = [];
    for (let r = 2; r <= sheet.getLastRow(); r++) {
      const o: Record<string, any> = {};
      keys.forEach((k, i) => (o[k] = sheet.cell(r, i + 1).v));
      if (o.id) out.push(o);
    }
    return out;
  }
  const advance = (ms: number) => void (clock.now += ms);
  const verifyLinkFrom = (mail: Sent) => {
    const m = mail.body.match(/https:\/\/[^\s]+\/verifikasi\/\?token=[^\s]+/);
    if (!m) throw new Error('tautan verifikasi tidak ditemukan di email');
    return m[0];
  };

  return { ctx, clock, props, cache, sheet, sheets, outbox, fetches, logs, state, folders, files, docs, call, raw, login, rows, advance, verifyLinkFrom };
}

export type Gas = ReturnType<typeof createGas>;

// ───────────── Data uji ─────────────
export const words = (n: number) => Array.from({ length: n }, (_, i) => `kata${i % 17}`).join(' ');

/** Awal berkas dengan magic number asli; byte pertama PNG 0x89 > 127 → menguji penanganan byte bertanda. */
export const PDF_B64 = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.from('x'.repeat(200))]).toString('base64');
export const PNG_B64 = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(300, 7)]).toString('base64');
export const JPG_B64 = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(300, 1)]).toString('base64');

export function validPayload(gas: Gas, over: Record<string, unknown> = {}) {
  return {
    fullName: 'Budi Santoso',
    email: 'budi@example.com',
    whatsapp: '081234567890',
    instagram: '@budi.s',
    schoolName: 'SMA Negeri 1 Makassar',
    city: 'Makassar',
    province: 'Sulawesi Selatan',
    grade: 'XII',
    orgName: 'OSIS',
    orgPosition: 'Ketua',
    orgTerm: '2025/2026',
    essay: words(500),
    consent: true,
    website: '',
    startedAt: gas.clock.now - 60_000,
    recaptchaToken: 'token-ok',
    files: [
      { kind: 'cv', base64: PDF_B64 },
      { kind: 'twibbon', base64: PNG_B64 },
    ],
    ...over,
  };
}
