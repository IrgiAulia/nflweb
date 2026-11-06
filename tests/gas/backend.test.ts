/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it } from 'vitest';
import { createGas, JPG_B64, PDF_B64, PNG_B64, validPayload, words, type Gas } from './harness';

let gas: Gas;
beforeEach(() => {
  gas = createGas();
});

const register = (over: Record<string, unknown> = {}) => gas.call('register', validPayload(gas, over));
const sessionOf = () => gas.login();

describe('Web App dasar', () => {
  it('doGet menjawab ping', () => {
    const out = JSON.parse(gas.ctx.doGet().getContent());
    expect(out.ok).toBe(true);
  });
  it('menolak JSON rusak, aksi tak dikenal, dan nama aksi turunan Object.prototype', () => {
    expect(gas.raw('{bukan json')).toMatchObject({ ok: false, code: 'bad_request' });
    expect(gas.raw('[]')).toMatchObject({ ok: false, code: 'bad_request' });
    expect(gas.call('nope')).toMatchObject({ ok: false, code: 'unknown_action' });
    expect(gas.call('constructor')).toMatchObject({ ok: false, code: 'unknown_action' });
    expect(gas.call('__proto__')).toMatchObject({ ok: false, code: 'unknown_action' });
  });
  it('getConfig mengikuti REGISTRATION_OPEN dan deadline', () => {
    expect(gas.call('getConfig').data).toMatchObject({ open: true, whatsappGroupUrl: 'https://chat.whatsapp.com/abc' });
    gas.props.set('REGISTRATION_DEADLINE', '2026-11-10T02:00:00+07:00'); // 19:00 UTC sebelumnya → sudah lewat dari 03:00Z
    expect(gas.call('getConfig').data.open).toBe(false);
    gas.props.set('REGISTRATION_DEADLINE', '2026-11-30T23:59:00+07:00');
    gas.props.set('REGISTRATION_OPEN', 'false');
    expect(gas.call('getConfig').data.open).toBe(false);
  });
});

describe('Pendaftaran', () => {
  it('jalur sukses: baris, folder, Docs esai, berkas, email verifikasi, tautan berasal dari SITE_URL', () => {
    const res = register();
    expect(res.ok).toBe(true);
    expect(res.data).toMatchObject({ email: 'budi@example.com', emailSent: true, whatsappGroupUrl: 'https://chat.whatsapp.com/abc' });
    expect(res.data.id).toMatch(/^NFL26-[A-Z2-9]{6}$/);

    const [row] = gas.rows();
    expect(row).toMatchObject({
      id: res.data.id,
      fullName: 'Budi Santoso',
      whatsapp: '6281234567890', // tetap string (kolom teks), tanpa kehilangan nol/angka
      instagram: '@budi.s',
      region: 'Sulawesi & Papua',
      status: 'Menunggu Verifikasi Email',
      emailVerified: 'Belum',
    });
    expect(typeof row.whatsapp).toBe('string');
    expect(row.folderUrl).toContain('drive.google.com/drive/folders/');
    expect(row.cvUrl).toContain('drive.google.com/file/d/');
    expect(row.twibbonUrl).toContain('drive.google.com/file/d/');
    expect(row.emailStatus).toMatch(/^Terkirim /);

    // Docs: penanda bagian + esai tersimpan
    const doc = [...gas.docs.values()][0];
    expect(doc.paras.map((p) => p.text)).toContain('ESAI MOTIVASI');
    expect(doc.paras.map((p) => p.text)).toContain('CATATAN REVIEWER');
    // Berkas masuk folder pendaftar dengan MIME hasil sniff
    const stored = [...gas.files.values()].filter((f) => f.mime !== 'application/vnd.google-apps.document');
    expect(stored.map((f) => f.mime).sort()).toEqual(['application/pdf', 'image/png']);
    expect(stored.find((f) => f.mime === 'image/png')!.bytes[0]).toBe(0x89);

    expect(gas.outbox).toHaveLength(1);
    expect(gas.outbox[0].to).toBe('budi@example.com');
    expect(gas.verifyLinkFrom(gas.outbox[0])).toMatch(/^https:\/\/nflugm\.com\/verifikasi\/\?token=/);
  });

  it('meneruskan token + secret ke reCAPTCHA dan menolak skor rendah / aksi salah / hostname asing / gagal', () => {
    register();
    expect(gas.fetches[0].url).toBe('https://www.google.com/recaptcha/api/siteverify');
    expect(gas.fetches[0].payload).toEqual({ secret: 'recaptcha-secret', response: 'token-ok' });

    const bad = (out: Record<string, unknown>, email: string) => {
      gas.state.fetchHandler = () => out;
      return register({ email });
    };
    expect(bad({ success: true, score: 0.2, action: 'register', hostname: 'nflugm.com' }, 'a1@example.com')).toMatchObject({ ok: false, code: 'captcha' });
    expect(bad({ success: true, score: 0.9, action: 'login', hostname: 'nflugm.com' }, 'a2@example.com')).toMatchObject({ ok: false, code: 'captcha' });
    expect(bad({ success: true, score: 0.9, action: 'register', hostname: 'evil.example' }, 'a3@example.com')).toMatchObject({ ok: false, code: 'captcha' });
    expect(bad({ success: false, 'error-codes': ['timeout-or-duplicate'] }, 'a4@example.com')).toMatchObject({ ok: false, code: 'captcha' });
    gas.state.fetchHandler = () => ({ success: true, score: 0.9, action: 'register', hostname: 'www.nflugm.com' });
    expect(register({ email: 'a5@example.com' }).ok).toBe(true); // www diterima
    expect(gas.rows()).toHaveLength(2);
  });

  it('gagal tertutup bila RECAPTCHA_SECRET kosong; RECAPTCHA_DISABLED=true hanya untuk uji', () => {
    gas.props.delete('RECAPTCHA_SECRET');
    expect(register()).toMatchObject({ ok: false, code: 'captcha_unconfigured' });
    gas.props.set('RECAPTCHA_DISABLED', 'true');
    expect(register().ok).toBe(true);
  });

  it('honeypot terisi → pura-pura sukses tanpa menulis apa pun; terlalu cepat ditolak', () => {
    const res = register({ website: 'http://spam.example' });
    expect(res.ok).toBe(true);
    expect(gas.rows()).toHaveLength(0);
    expect(gas.outbox).toHaveLength(0);
    expect(register({ startedAt: gas.clock.now - 2000 })).toMatchObject({ ok: false, code: 'too_fast' });
    expect(register({ startedAt: 'abc' })).toMatchObject({ ok: false, code: 'too_fast' });
  });

  it('menolak saat pendaftaran ditutup', () => {
    gas.props.set('REGISTRATION_OPEN', 'false');
    expect(register()).toMatchObject({ ok: false, code: 'closed' });
  });

  it('validasi sisi server mengembalikan fieldErrors per kolom', () => {
    const res = register({ email: 'bukan-email', essay: words(100), province: 'Atlantis', consent: false, whatsapp: '123' });
    expect(res).toMatchObject({ ok: false, code: 'validation' });
    expect(Object.keys(res.fieldErrors).sort()).toEqual(['consent', 'email', 'essay', 'province', 'whatsapp']);
    expect(res.fieldErrors.essay).toBe('Esai minimal 450 kata');
    expect(gas.rows()).toHaveLength(0);
  });

  it('berkas: tipe asli dicek dari magic bytes, bukan nama/klaim klien; ukuran dibatasi', () => {
    // PNG dikirim sebagai CV → ditolak; PDF dikirim sebagai twibbon → ditolak
    const swapped = register({ files: [{ kind: 'cv', base64: PNG_B64 }, { kind: 'twibbon', base64: PDF_B64 }] });
    expect(swapped.fieldErrors).toMatchObject({ cv: 'CV harus berupa file PDF', twibbon: 'Bukti twibbon harus berupa gambar JPG, PNG, atau WebP' });
    // hilang
    expect(register({ files: [] }).fieldErrors).toMatchObject({ cv: 'CV wajib diunggah', twibbon: 'Bukti twibbon wajib diunggah' });
    // terlalu besar (CV > 1,5 MB)
    const big = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(1.6 * 1024 * 1024, 1)]).toString('base64');
    expect(register({ files: [{ kind: 'cv', base64: big }, { kind: 'twibbon', base64: PNG_B64 }] }).fieldErrors.cv).toMatch(/melebihi 1\.5 MB/);
    // base64 tak valid
    expect(register({ files: [{ kind: 'cv', base64: '%%%' }, { kind: 'twibbon', base64: PNG_B64 }] }).fieldErrors.cv).toBe('CV tidak terbaca');
    // JPEG sah
    expect(register({ files: [{ kind: 'cv', base64: PDF_B64 }, { kind: 'twibbon', base64: JPG_B64 }] }).ok).toBe(true);
  });

  it('email ganda ditolak (tanpa membedakan huruf besar/kecil), baris tidak bertambah', () => {
    expect(register().ok).toBe(true);
    const dup = register({ email: 'BUDI@Example.com' });
    expect(dup).toMatchObject({ ok: false, code: 'duplicate', fieldErrors: { email: 'Email ini sudah dipakai untuk mendaftar' } });
    expect(gas.rows()).toHaveLength(1);
  });

  it('bukan rumus: nama diawali = + - @ tetap teks di sheet (formula injection)', () => {
    const evil = '=HYPERLINK("http://evil.example","klik")';
    expect(register({ fullName: evil, orgName: '+SUM(1)', city: '-2+3', schoolName: '@cmd|calc' }).ok).toBe(true);
    expect(gas.sheet.grid.flat().filter((c) => c.formula)).toHaveLength(0);
    expect(gas.rows()[0]).toMatchObject({ fullName: evil, orgName: '+SUM(1)', city: '-2+3', schoolName: '@cmd|calc' });
  });

  it('berkas gagal disimpan → baris pesanan dibatalkan dan tidak ada email', () => {
    gas.state.failCreateFolder = true;
    const res = register();
    expect(res).toMatchObject({ ok: false, code: 'save_failed' });
    expect(gas.rows()).toHaveLength(0);
    expect(gas.outbox).toHaveLength(0);
    // pendaftar yang sama boleh mencoba lagi setelah masalah hilang
    gas.state.failCreateFolder = false;
    expect(register().ok).toBe(true);
  });

  it('email gagal terkirim tidak menggagalkan pendaftaran; statusnya tercatat', () => {
    gas.state.mailQuota = 0;
    const res = register();
    expect(res.ok).toBe(true);
    expect(res.data.emailSent).toBe(false);
    expect(gas.rows()[0].emailStatus).toMatch(/^Gagal: /);
    expect(gas.rows()[0].cvUrl).toContain('drive.google.com'); // tautan berkas tetap dicatat
  });

  it('batas pendaftaran harian', () => {
    gas.props.set('DAILY_REGISTRATION_LIMIT', '2');
    expect(register({ email: 'a@example.com' }).ok).toBe(true);
    expect(register({ email: 'b@example.com' }).ok).toBe(true);
    expect(register({ email: 'c@example.com' })).toMatchObject({ ok: false, code: 'daily_limit' });
    gas.advance(24 * 3600 * 1000);
    expect(register({ email: 'c@example.com', startedAt: gas.clock.now - 60_000 }).ok).toBe(true);
  });

  it('sheet baru (26 kolom, 1000 baris) diperlebar otomatis', () => {
    expect(gas.sheet.maxCols).toBe(26);
    register();
    expect(gas.sheet.maxCols).toBeGreaterThanOrEqual(30);
    gas.sheet.maxRows = 3; // hampir penuh: baris ke-2 ada, ke-3 ada, ke-4 harus menambah kapasitas
    register({ email: 'b@example.com' });
    register({ email: 'c@example.com' });
    expect(gas.rows()).toHaveLength(3);
    expect(gas.sheet.maxRows).toBeGreaterThanOrEqual(4);
  });

  it('tidak pernah memegang lock bersarang (deadlock di produksi)', () => {
    // harness melempar bila lock dimasuki ulang; jalankan seluruh alur penulisan
    const id = register().data.id;
    const link = gas.verifyLinkFrom(gas.outbox[0]);
    expect(gas.call('verifyEmail', { token: new URL(link).searchParams.get('token') }).ok).toBe(true);
    const s = sessionOf();
    expect(gas.call('review', { id, patch: { scoreEssay: 3 } }, s).ok).toBe(true);
    expect(gas.state.lockHeld).toBe(false);
  });
});

describe('Verifikasi email', () => {
  const tokenOf = (mail: { body: string }) => new URL(gas.verifyLinkFrom(mail as any)).searchParams.get('token')!;

  it('memverifikasi, mengubah status, idempoten ("already"), dan menaikkan rev', () => {
    register();
    const t = tokenOf(gas.outbox[0]);
    const before = gas.call('poll', {}, sessionOf()).data.rev;
    const ok = gas.call('verifyEmail', { token: t });
    expect(ok).toMatchObject({ ok: true, data: { status: 'verified', name: 'Budi' } });
    expect(gas.rows()[0]).toMatchObject({ emailVerified: 'Ya', status: 'Menunggu Review' });
    expect(gas.call('verifyEmail', { token: t }).data.status).toBe('already');
    expect(gas.call('poll', { rev: before }, sessionOf()).data.changed).toBe(true);
  });

  it('menolak token palsu, rusak, kedaluwarsa (48 jam), dan milik baris yang tak ada', () => {
    register();
    const t = tokenOf(gas.outbox[0]);
    const [payload, sig] = t.split('.');
    expect(gas.call('verifyEmail', { token: payload + '.' + sig.slice(0, -2) + 'AA' })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('verifyEmail', { token: 'abc' })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('verifyEmail', {})).toMatchObject({ ok: false, code: 'invalid' });
    gas.advance(49 * 3600 * 1000);
    expect(gas.call('verifyEmail', { token: t })).toMatchObject({ ok: false, code: 'expired', status: 'expired' });
    // token sah untuk ID yang tidak ada di sheet
    gas.advance(-49 * 3600 * 1000);
    gas.sheet.deleteRow(2);
    expect(gas.call('verifyEmail', { token: t })).toMatchObject({ ok: false, code: 'invalid' });
  });

  it('token verifikasi tidak bisa dipakai sebagai sesi panitia (pemisahan tujuan)', () => {
    register();
    const t = tokenOf(gas.outbox[0]);
    expect(gas.call('poll', {}, t)).toMatchObject({ ok: false, code: 'unauthorized' });
  });
});

describe('Kirim ulang verifikasi (publik)', () => {
  it('respons selalu sama untuk email terdaftar maupun tidak (tidak membocorkan), email hanya ke yang berhak', () => {
    register();
    gas.outbox.length = 0;
    const a = gas.call('resendVerification', { email: 'budi@example.com' });
    const b = gas.call('resendVerification', { email: 'tidak-ada@example.com' });
    expect(a).toEqual(b);
    expect(a.ok).toBe(true);
    expect(gas.outbox).toHaveLength(1);
    expect(gas.outbox[0].to).toBe('budi@example.com');
  });
  it('dibatasi jeda per alamat; email tidak valid ditolak; yang sudah terverifikasi tidak dikirimi', () => {
    register();
    const t = new URL(gas.verifyLinkFrom(gas.outbox[0])).searchParams.get('token')!;
    gas.outbox.length = 0;
    expect(gas.call('resendVerification', { email: 'x' })).toMatchObject({ ok: false, code: 'validation' });
    expect(gas.call('resendVerification', { email: 'budi@example.com' }).ok).toBe(true);
    expect(gas.call('resendVerification', { email: 'budi@example.com' })).toMatchObject({ ok: false, code: 'rate' });
    gas.advance(121_000);
    gas.call('verifyEmail', { token: t });
    gas.outbox.length = 0;
    expect(gas.call('resendVerification', { email: 'budi@example.com' }).ok).toBe(true);
    expect(gas.outbox).toHaveLength(0);
  });
});

describe('Login panitia & sesi', () => {
  it('berhasil dengan token benar; nama dibersihkan; sesi bertanda tangan dan berbatas waktu 8 jam', () => {
    const res = gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef', name: '  Ani\u0000\n Putri  ' });
    expect(res.ok).toBe(true);
    expect(res.data.name).toBe('Ani Putri');
    expect(res.data.expiresAt).toBe(gas.clock.now + 8 * 3600 * 1000);
    expect(gas.call('poll', {}, res.data.session).ok).toBe(true);
    gas.advance(8 * 3600 * 1000 + 1000);
    expect(gas.call('poll', {}, res.data.session)).toMatchObject({ ok: false, code: 'unauthorized' });
  });
  it('nama kosong → "Panitia"', () => {
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' }).data.name).toBe('Panitia');
  });
  it('token salah ditolak; setelah 10 kegagalan global, token benar pun ditahan sampai jendela 15 menit lewat', () => {
    for (let i = 0; i < 10; i++) expect(gas.call('panitiaLogin', { token: 'salah-' + i })).toMatchObject({ ok: false, code: 'invalid_token' });
    expect(gas.call('panitiaLogin', { token: 'salah-lagi' })).toMatchObject({ ok: false, code: 'rate' });
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' })).toMatchObject({ ok: false, code: 'rate' });
    gas.advance(901_000);
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' }).ok).toBe(true);
  });
  it('login sukses mereset hitungan gagal', () => {
    for (let i = 0; i < 5; i++) gas.call('panitiaLogin', { token: 'salah' });
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' }).ok).toBe(true);
    for (let i = 0; i < 9; i++) gas.call('panitiaLogin', { token: 'salah' });
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' }).ok).toBe(true);
  });
  it('gagal tertutup bila PANITIA_TOKEN kosong atau < 20 karakter', () => {
    gas.props.set('PANITIA_TOKEN', 'pendek');
    expect(gas.call('panitiaLogin', { token: 'pendek' })).toMatchObject({ ok: false, code: 'unconfigured' });
    gas.props.delete('PANITIA_TOKEN');
    expect(gas.call('panitiaLogin', { token: '' })).toMatchObject({ ok: false, code: 'unconfigured' });
  });
  it('mengganti PANITIA_TOKEN (atau AUTH_SECRET) membatalkan semua sesi lama', () => {
    const s = sessionOf();
    expect(gas.call('poll', {}, s).ok).toBe(true);
    gas.props.set('PANITIA_TOKEN', 'token-baru-yang-panjang-0123456789');
    expect(gas.call('poll', {}, s)).toMatchObject({ ok: false, code: 'unauthorized' });
    gas.props.set('PANITIA_TOKEN', 'panitia-token-0123456789abcdef');
    expect(gas.call('poll', {}, s).ok).toBe(true);
    gas.props.set('AUTH_SECRET', 'rahasia-lain-yang-cukup-panjang-123');
    expect(gas.call('poll', {}, s)).toMatchObject({ ok: false, code: 'unauthorized' });
  });
  it('semua aksi panitia menolak tanpa sesi / sesi acak / sesi dimodifikasi', () => {
    const s = sessionOf();
    const [p, sig] = s.split('.');
    const forged = Buffer.from(JSON.stringify({ name: 'Hacker', exp: 9999999999 })).toString('base64url') + '.' + sig;
    for (const action of ['poll', 'get', 'review', 'getFile', 'resendToRegistrant', 'sendDecision']) {
      for (const bad of [undefined, '', 'x.y', forged, p + '.AAAA']) {
        expect(gas.call(action, { id: 'NFL26-AAAAAA' }, bad as string)).toMatchObject({ ok: false, code: 'unauthorized' });
      }
    }
  });
});

describe('Portal: poll / get / review', () => {
  let id: string;
  let s: string;
  beforeEach(() => {
    id = register().data.id;
    s = sessionOf();
  });

  it('poll: mengirim data penuh saat rev berbeda, ringan saat sama', () => {
    const first = gas.call('poll', {}, s).data;
    expect(first.changed).toBe(true);
    expect(first.registrations).toHaveLength(1);
    expect(first.registrations[0]).toMatchObject({ id, emailVerified: false, totalScore: null, status: 'Menunggu Verifikasi Email' });
    expect(first.sheetUrl).toContain('docs.google.com/spreadsheets');
    expect(gas.call('poll', { rev: first.rev }, s).data).toEqual({ rev: first.rev, changed: false });
  });

  it('get: detail + esai terambil dari antara penanda; error Docs tidak menjatuhkan permintaan', () => {
    const got = gas.call('get', { id, essay: true }, s).data;
    expect(got.registration.id).toBe(id);
    expect(got.essay.split(/\s+/)).toHaveLength(500);
    expect(got.essay).not.toContain('CATATAN REVIEWER');
    gas.state.failDocs = true;
    const err = gas.call('get', { id, essay: true }, s);
    expect(err.ok).toBe(true);
    expect(err.data).toMatchObject({ essay: null, essayError: true });
    expect(gas.call('get', { id: 'NFL26-ZZZZZZ' }, s)).toMatchObject({ ok: false, code: 'not_found' });
    expect(gas.call('get', { id: '../etc' }, s)).toMatchObject({ ok: false, code: 'validation' });
  });

  it('review: nilai, total dihitung server, status otomatis "Sedang Direview", jejak di Docs, rev naik', () => {
    gas.call('verifyEmail', { token: new URL(gas.verifyLinkFrom(gas.outbox[0])).searchParams.get('token') });
    const before = gas.call('poll', {}, s).data;
    const reg = before.registrations[0];
    const res = gas.call('review', { id, expectedUpdatedAt: reg.updatedAt, patch: { scoreEssay: 4, scoreLeadership: 5, scoreContribution: 3, status: 'Menunggu Review', notes: 'Bagus' } }, s);
    expect(res.ok).toBe(true);
    expect(res.data.registration).toMatchObject({ scoreEssay: 4, scoreLeadership: 5, scoreContribution: 3, totalScore: 12, status: 'Sedang Direview', notes: 'Bagus', reviewedBy: 'Reviewer Satu' });
    expect(gas.rows()[0]).toMatchObject({ totalScore: 12, status: 'Sedang Direview' });
    expect(typeof gas.rows()[0].scoreEssay).toBe('number');
    expect(gas.call('poll', { rev: before.rev }, s).data.changed).toBe(true);
    const note = [...gas.docs.values()][0].paras.at(-1)!.text;
    expect(note).toContain('Reviewer Satu');
    expect(note).toContain('4/5/3 (12/15)');
    expect(note).toContain('Bagus');
  });

  it('review: patch parsial tidak menghapus skor lain; null menghapus skor; total null bila semua kosong', () => {
    gas.call('review', { id, patch: { scoreEssay: 4, scoreLeadership: 5 } }, s);
    const a = gas.call('review', { id, patch: { scoreContribution: 2 } }, s).data.registration;
    expect([a.scoreEssay, a.scoreLeadership, a.scoreContribution, a.totalScore]).toEqual([4, 5, 2, 11]);
    const b = gas.call('review', { id, patch: { scoreEssay: null } }, s).data.registration;
    expect([b.scoreEssay, b.totalScore]).toEqual([null, 7]);
    gas.call('review', { id, patch: { scoreLeadership: null, scoreContribution: null } }, s);
    expect(gas.rows()[0].totalScore).toBe('');
  });

  it('review: updatedAt selalu naik walau dua simpanan di milidetik yang sama', () => {
    const a = gas.call('review', { id, patch: { notes: 'a' } }, s).data.registration;
    const b = gas.call('review', { id, patch: { notes: 'b' } }, s).data.registration;
    expect(Date.parse(b.updatedAt)).toBeGreaterThan(Date.parse(a.updatedAt));
  });

  it('review: konflik bila expectedUpdatedAt basi → 409-setara dengan data terbaru; data tidak berubah', () => {
    const stale = gas.call('poll', {}, s).data.registrations[0].updatedAt;
    gas.call('review', { id, patch: { scoreEssay: 5 } }, s);
    const res = gas.call('review', { id, expectedUpdatedAt: stale, patch: { scoreEssay: 1 } }, s);
    expect(res).toMatchObject({ ok: false, code: 'conflict', conflict: true });
    expect(res.registration.scoreEssay).toBe(5);
    expect(gas.rows()[0].scoreEssay).toBe(5);
  });

  it('review: validasi patch (skor 1–5 bulat, status sah, kunci tak dikenal ditolak, catatan ≤ 4000)', () => {
    const bad = (patch: unknown) => gas.call('review', { id, patch }, s);
    for (const patch of [{ scoreEssay: 6 }, { scoreEssay: 0 }, { scoreEssay: 2.5 }, { scoreEssay: '3' }, { status: 'Hebat' }, { notes: 'x'.repeat(4001) }, { fullName: 'Hack' }, { id: 'NFL26-AAAAAA' }, [], null, 'x']) {
      expect(bad(patch)).toMatchObject({ ok: false, code: 'validation' });
    }
    expect(bad({ notes: 'x'.repeat(4000) }).ok).toBe(true);
    expect(bad({ status: 'Lolos' }).ok).toBe(true);
  });

  it('review: catatan reviewer berawalan = tetap teks (bukan rumus)', () => {
    gas.call('review', { id, patch: { notes: '=IMPORTXML("http://evil")' } }, s);
    expect(gas.sheet.grid.flat().filter((c) => c.formula)).toHaveLength(0);
  });

  it('review: kegagalan Docs tidak menggagalkan penyimpanan nilai', () => {
    gas.state.failDocs = true;
    expect(gas.call('review', { id, patch: { scoreEssay: 3 } }, s).ok).toBe(true);
    expect(gas.rows()[0].scoreEssay).toBe(3);
  });

  it('review: pendaftar tak ada → not_found', () => {
    expect(gas.call('review', { id: 'NFL26-ZZZZZZ', patch: { notes: 'x' } }, s)).toMatchObject({ ok: false, code: 'not_found' });
  });
});

describe('Edit manual di Spreadsheet', () => {
  it('onSheetEdit menaikkan rev; edit kolom penilaian menghitung total dan mencatat editor', () => {
    register();
    const s = sessionOf();
    const rev = gas.call('poll', {}, s).data.rev;
    const c = gas.ctx.colIndex_('scoreEssay');
    for (let i = 0; i < 3; i++) gas.sheet.write(2, c + i, i + 2);
    const range = gas.sheet.getRange(2, c, 1, 3);
    gas.ctx.onSheetEdit({ range });
    expect(gas.rows()[0]).toMatchObject({ totalScore: 9, reviewedBy: 'editor@example.com' });
    expect(gas.call('poll', { rev }, s).data.changed).toBe(true);
  });
  it('edit di tab lain atau baris header diabaikan', () => {
    const rev = gas.ctx.getRev_();
    const other = gas.ctx.SpreadsheetApp.getActive().insertSheet('Lain');
    gas.ctx.onSheetEdit({ range: other.getRange(2, 1) });
    gas.ctx.onSheetEdit({ range: gas.sheet.getRange(1, 1) });
    expect(gas.ctx.getRev_()).toBe(rev);
  });
});

describe('Berkas pendaftar (getFile)', () => {
  it('mengembalikan base64 + MIME sebenarnya; kind tak sah ditolak', () => {
    const id = register().data.id;
    const s = sessionOf();
    const cv = gas.call('getFile', { id, kind: 'cv' }, s).data;
    expect(cv.mime).toBe('application/pdf');
    expect(Buffer.from(cv.base64, 'base64').subarray(0, 5).toString()).toBe('%PDF-');
    const tw = gas.call('getFile', { id, kind: 'twibbon' }, s).data;
    expect(tw.mime).toBe('image/png');
    expect(Buffer.from(tw.base64, 'base64')[0]).toBe(0x89);
    expect(gas.call('getFile', { id, kind: 'essay' }, s)).toMatchObject({ ok: false, code: 'validation' });
    expect(gas.call('getFile', { id: 'NFL26-ZZZZZZ', kind: 'cv' }, s)).toMatchObject({ ok: false, code: 'not_found' });
  });
});

describe('Email oleh panitia', () => {
  let id: string;
  let s: string;
  beforeEach(() => {
    id = register().data.id;
    s = sessionOf();
    gas.outbox.length = 0;
  });

  it('kirim ulang verifikasi: hanya bila belum terverifikasi; mencatat siapa yang mengirim', () => {
    expect(gas.call('resendToRegistrant', { id }, s).ok).toBe(true);
    expect(gas.outbox).toHaveLength(1);
    expect(gas.rows()[0].emailStatus).toMatch(/^Terkirim ulang .* oleh Reviewer Satu$/);
    gas.call('verifyEmail', { token: new URL(gas.verifyLinkFrom(gas.outbox[0])).searchParams.get('token') });
    expect(gas.call('resendToRegistrant', { id }, s)).toMatchObject({ ok: false, code: 'conflict_state' });
  });

  it('email hasil: butuh status final, sekali per pendaftar kecuali force, isi sesuai keputusan', () => {
    expect(gas.call('sendDecision', { id }, s)).toMatchObject({ ok: false, code: 'conflict_state' });
    gas.call('review', { id, patch: { status: 'Lolos' } }, s);
    expect(gas.call('sendDecision', { id }, s).ok).toBe(true);
    expect(gas.outbox[0].subject).toContain('lolos');
    expect(gas.outbox[0].htmlBody).toContain('Gabung Grup WhatsApp Peserta');
    expect(gas.rows()[0].decisionEmailSentAt).toMatch(/^2026-/);
    const again = gas.call('sendDecision', { id }, s);
    expect(again).toMatchObject({ ok: false, code: 'conflict_state' });
    expect(again.sentAt).toBeTruthy();
    expect(gas.call('sendDecision', { id, force: true }, s).ok).toBe(true);
    expect(gas.outbox).toHaveLength(2);
  });

  it('keputusan Cadangan / Tidak Lolos memakai teks masing-masing tanpa tombol WhatsApp', () => {
    gas.call('review', { id, patch: { status: 'Cadangan' } }, s);
    gas.call('sendDecision', { id }, s);
    expect(gas.outbox[0].subject).toContain('cadangan');
    expect(gas.outbox[0].htmlBody).not.toContain('chat.whatsapp.com');
    gas.call('review', { id, patch: { status: 'Tidak Lolos' } }, s);
    gas.call('sendDecision', { id, force: true }, s);
    expect(gas.outbox[1].subject).toBe('Hasil seleksi NFL 2026');
  });

  it('nama pendaftar di-escape di HTML email', () => {
    const r = register({ email: 'x@example.com', fullName: '<img src=x onerror=alert(1)>' });
    expect(r.ok).toBe(true);
    const html = gas.outbox.at(-1)!.htmlBody;
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img');
  });

  it('gagal kirim (kuota habis) → error terstruktur, penanda terkirim tidak diset', () => {
    gas.call('review', { id, patch: { status: 'Lolos' } }, s);
    gas.state.mailQuota = 0;
    expect(gas.call('sendDecision', { id }, s)).toMatchObject({ ok: false, code: 'email_failed' });
    expect(gas.rows()[0].decisionEmailSentAt).toBe('');
  });
});

describe('Konfigurasi & keamanan tambahan', () => {
  it('tanpa AUTH_SECRET: login dan verifikasi gagal tertutup, bukan memakai kunci kosong', () => {
    gas.props.delete('AUTH_SECRET');
    expect(gas.call('panitiaLogin', { token: 'panitia-token-0123456789abcdef' })).toMatchObject({ ok: false, code: 'unconfigured' });
    expect(gas.call('verifyEmail', { token: 'a.b' })).toMatchObject({ ok: false });
  });
  it('tautan verifikasi hanya mau dikirim bila berasal dari SITE_URL', () => {
    expect(() => gas.ctx.sendVerificationEmail_('a@example.com', 'A', 'NFL26-AAAAAA', 'https://evil.example/verifikasi/?token=x')).toThrow(/SITE_URL/);
  });
  it('SITE_URL kosong → pendaftaran tetap tersimpan, email gagal tercatat (tidak ada tautan palsu)', () => {
    gas.props.set('SITE_URL', '');
    const res = register();
    expect(res.ok).toBe(true);
    expect(res.data.emailSent).toBe(false);
    expect(gas.outbox).toHaveLength(0);
  });
  it('permintaan > 9 MB ditolak sebelum diproses', () => {
    expect(gas.raw(JSON.stringify({ action: 'getConfig', pad: 'x'.repeat(9 * 1024 * 1024 + 10) }))).toMatchObject({ ok: false, code: 'too_large' });
  });
  it('kesalahan tak terduga tidak membocorkan detail internal', () => {
    gas.ctx.SpreadsheetApp.getActive = () => {
      throw new Error('rahasia: stacktrace internal');
    };
    const res = gas.call('poll', {}, sessionOf());
    expect(res).toMatchObject({ ok: false, code: 'server' });
    expect(JSON.stringify(res)).not.toContain('rahasia');
  });
  it('setiap respons memiliki bentuk {ok:boolean} dan JSON valid (CORS tanpa preflight bergantung pada ini)', () => {
    for (const a of ['getConfig', 'register', 'verifyEmail', 'resendVerification', 'panitiaLogin', 'poll']) {
      expect(typeof gas.call(a, {}).ok).toBe('boolean');
    }
  });
});
