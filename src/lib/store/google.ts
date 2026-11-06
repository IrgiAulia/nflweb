import 'server-only';
import { Readable } from 'node:stream';
import { sheets as sheetsApi } from '@googleapis/sheets';
import { google as cfgGoogle } from '@/lib/env';
import { callAppsScript } from '@/lib/google/apps-script';
import { googleAuth } from '@/lib/google/auth';
import { COLUMNS, col, colLetter, fromRow, HEADERS, LAST_COL, toRow } from '@/lib/google/columns';
import { appendReviewerNote, readEssay, streamDriveFile } from '@/lib/google/docs';
import type { FileKind } from '@/lib/registration/files';
import { MAX_TOTAL_SCORE, ConflictError, DuplicateEmailError, type NewRegistration, type Registration, type ReviewPatch, type UploadedFile } from '@/lib/registration/types';
import { applyReview, blankRegistration, newRegistrationId, reviewChanged } from '@/lib/store/review';
import type { FileStream, RegistrationStore, Reviewer } from '@/lib/store/types';

const CACHE_TTL_MS = 4000;

interface SaveRegistrationResult {
  folderUrl: string;
  essayUrl: string;
  cvUrl: string;
  twibbonUrl: string;
}

/**
 * Sheet "Pendaftar" = sumber kebenaran.
 * - Tulis/baca baris: Sheets API (service account)
 * - Folder, Docs esai, berkas: dibuat Apps Script (milik akun panitia, bebas masalah kuota service account)
 * - Esai dibaca & catatan reviewer ditambahkan lewat Docs API; berkas ditayangkan lewat Drive API
 */
export class GoogleStore implements RegistrationStore {
  private cache: { at: number; rows: Registration[] } | null = null;
  private inflight: Promise<Registration[]> | null = null;
  private headerReady = false;

  private api() {
    return sheetsApi({ version: 'v4', auth: googleAuth() as never });
  }
  private get tab() {
    return cfgGoogle().sheetTab;
  }
  private get sheetId() {
    return cfgGoogle().sheetId;
  }
  private range(a1: string) {
    return `'${this.tab.replace(/'/g, "''")}'!${a1}`;
  }

  /** Pastikan header ada (idempoten). Apps Script setupSheet() menambah dropdown & pewarnaan. */
  private async ensureHeader() {
    if (this.headerReady) return;
    const res = await this.api().spreadsheets.values.get({ spreadsheetId: this.sheetId, range: this.range(`A1:${LAST_COL}1`) });
    const current = (res.data.values?.[0] ?? []) as string[];
    if (current.length === 0 || current[0] !== HEADERS[0]) {
      await this.api().spreadsheets.values.update({
        spreadsheetId: this.sheetId,
        range: this.range(`A1:${LAST_COL}1`),
        valueInputOption: 'RAW',
        requestBody: { values: [HEADERS] },
      });
    }
    this.headerReady = true;
  }

  private invalidate() {
    this.cache = null;
  }

  async list(): Promise<Registration[]> {
    if (this.cache && Date.now() - this.cache.at < CACHE_TTL_MS) return this.cache.rows;
    if (this.inflight) return this.inflight;
    this.inflight = (async () => {
      try {
        await this.ensureHeader();
        const res = await this.api().spreadsheets.values.get({
          spreadsheetId: this.sheetId,
          range: this.range(`A2:${LAST_COL}`),
          valueRenderOption: 'UNFORMATTED_VALUE',
        });
        const rows = (res.data.values ?? []).map((r) => fromRow(r)).filter((r): r is Registration => r !== null);
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        this.cache = { at: Date.now(), rows };
        return rows;
      } finally {
        this.inflight = null;
      }
    })();
    return this.inflight;
  }

  async findByEmail(email: string) {
    this.invalidate();
    const e = email.toLowerCase();
    return (await this.list()).find((r) => r.email === e) ?? null;
  }

  async get(id: string) {
    // Detail selalu segar agar reviewer melihat perubahan terbaru sebelum menyimpan.
    this.invalidate();
    return (await this.list()).find((r) => r.id === id) ?? null;
  }

  async create(input: NewRegistration, files: UploadedFile[]): Promise<Registration> {
    await this.ensureHeader();
    if (await this.findByEmail(input.email)) throw new DuplicateEmailError();
    const id = newRegistrationId();
    const reg = blankRegistration(id, input);

    const saved = await callAppsScript<SaveRegistrationResult>('saveRegistration', {
      id,
      createdAt: reg.createdAt,
      applicant: {
        fullName: reg.fullName,
        email: reg.email,
        schoolName: reg.schoolName,
        city: reg.city,
        province: reg.province,
        region: reg.region,
        orgName: reg.orgName,
        orgPosition: reg.orgPosition,
      },
      essay: input.essay,
      files: files.map((f) => ({ kind: f.kind, name: f.name, mime: f.mime, base64: Buffer.from(f.bytes).toString('base64') })),
    });
    Object.assign(reg, saved);

    await this.api().spreadsheets.values.append({
      spreadsheetId: this.sheetId,
      range: this.range('A:A'),
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [toRow(reg)] },
    });
    this.invalidate();
    return reg;
  }

  /** Cari nomor baris (1-based) berdasarkan ID di kolom A. */
  private async rowNumber(id: string): Promise<number | null> {
    const res = await this.api().spreadsheets.values.get({ spreadsheetId: this.sheetId, range: this.range('A:A') });
    const idx = (res.data.values ?? []).findIndex((r) => r[0] === id);
    return idx < 1 ? null : idx + 1;
  }

  async review(id: string, patch: ReviewPatch, by: Reviewer, expectedUpdatedAt?: string): Promise<Registration> {
    const current = await this.get(id);
    if (!current) throw new Error('Pendaftar tidak ditemukan');
    if (expectedUpdatedAt && current.updatedAt !== expectedUpdatedAt) throw new ConflictError(current);

    const next = applyReview(current, patch, by);
    const row = await this.rowNumber(id);
    if (!row) throw new Error('Baris pendaftar tidak ditemukan di sheet');

    // Kolom hasil review bersebelahan: Skor Esai … Diperbarui Pada
    const first = col('scoreEssay');
    const last = col('updatedAt');
    const cells = toRow(next).slice(first, last + 1);
    await this.api().spreadsheets.values.update({
      spreadsheetId: this.sheetId,
      range: this.range(`${colLetter(first)}${row}:${colLetter(last)}${row}`),
      valueInputOption: 'RAW',
      requestBody: { values: [cells] },
    });
    this.invalidate();

    // Jejak di dokumen esai (best-effort: kegagalan Docs tidak menggagalkan penyimpanan nilai).
    if (reviewChanged(current, next) && current.essayUrl.startsWith('http')) {
      const stamp = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' });
      const entry = `[${stamp} WIB] ${by.name} — Skor ${next.scoreEssay ?? '-'}/${next.scoreLeadership ?? '-'}/${next.scoreContribution ?? '-'} (${next.totalScore ?? '-'}/${MAX_TOTAL_SCORE}) — Status: ${next.status}${next.notes ? `\n${next.notes}` : ''}`;
      appendReviewerNote(current.essayUrl, entry).catch((e) => console.error('[docs] gagal menambah catatan reviewer:', e instanceof Error ? e.message : e));
    }
    return next;
  }

  async markVerified(id: string) {
    const current = await this.get(id);
    if (!current) return null;
    if (current.emailVerified) return { registration: current, alreadyVerified: true };
    const row = await this.rowNumber(id);
    if (!row) return null;
    const now = new Date().toISOString();
    const nextStatus = current.status === 'Menunggu Verifikasi Email' ? 'Menunggu Review' : current.status;
    const L = (key: Parameters<typeof col>[0]) => colLetter(col(key));
    await this.api().spreadsheets.values.batchUpdate({
      spreadsheetId: this.sheetId,
      requestBody: {
        valueInputOption: 'RAW',
        data: [
          { range: this.range(`${L('emailVerified')}${row}:${L('verifiedAt')}${row}`), values: [['Ya', now]] },
          { range: this.range(`${L('status')}${row}`), values: [[nextStatus]] },
          { range: this.range(`${L('updatedAt')}${row}`), values: [[now]] },
        ],
      },
    });
    this.invalidate();
    return { registration: { ...current, emailVerified: true, verifiedAt: now, status: nextStatus, updatedAt: now }, alreadyVerified: false };
  }

  private async setCell(id: string, key: keyof Registration, value: string) {
    const row = await this.rowNumber(id);
    if (!row) return;
    await this.api().spreadsheets.values.update({
      spreadsheetId: this.sheetId,
      range: this.range(`${colLetter(col(key))}${row}`),
      valueInputOption: 'RAW',
      requestBody: { values: [[value]] },
    });
    this.invalidate();
  }

  async setEmailStatus(id: string, status: string) {
    await this.setCell(id, 'emailStatus', status);
  }

  async markDecisionEmailSent(id: string) {
    await this.setCell(id, 'decisionEmailSentAt', new Date().toISOString());
  }

  async getEssay(id: string) {
    const reg = await this.get(id);
    return reg?.essayUrl ? readEssay(reg.essayUrl) : '';
  }

  async openFile(id: string, kind: FileKind): Promise<FileStream | null> {
    const reg = await this.get(id);
    const url = reg ? (kind === 'cv' ? reg.cvUrl : reg.twibbonUrl) : '';
    if (!url) return null;
    const file = await streamDriveFile(url);
    if (!file) return null;
    return { body: Readable.toWeb(file.stream as Readable) as ReadableStream<Uint8Array>, mime: file.mime, filename: file.name, size: file.size };
  }
}

export { COLUMNS };
