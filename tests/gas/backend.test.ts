/* eslint-disable @typescript-eslint/no-explicit-any */
import { beforeEach, describe, expect, it } from 'vitest';
import { createGas, JPG_B64, PDF_B64, PNG_B64, VIDEO_URL, validFiles, validPayload, type Gas } from './harness';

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
  it('jalur sukses: baris, folder, empat berkas, tautan video, email verifikasi, tautan berasal dari SITE_URL', () => {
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
    for (const key of ['essayUrl', 'innovationUrl', 'cvUrl', 'twibbonUrl', 'paymentUrl']) expect(row[key], key).toContain('drive.google.com/file/d/');
    expect(row.videoUrl).toBe(VIDEO_URL); // tautan video disimpan apa adanya (tanpa diunduh)
    expect(row.emailStatus).toMatch(/^Terkirim /);

    // Berkas masuk folder pendaftar dengan MIME hasil sniff dan nama yang jelas
    const stored = [...gas.files.values()];
    expect(stored.map((f) => f.mime).sort()).toEqual(['application/pdf', 'application/pdf', 'application/pdf', 'image/jpeg', 'image/png']);
    expect(stored.find((f) => f.mime === 'image/png')!.bytes[0]).toBe(0x89);
    expect(stored.map((f) => f.name.split(' - ')[1]).sort()).toEqual(['Bukti Pembayaran', 'CV', 'Esai Inovasi', 'Motivation Letter', 'Twibbon']);
    expect(stored.every((f) => f.parent && gas.folders.get(f.parent)!.name.startsWith(res.data.id))).toBe(true);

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
    const res = register({ email: 'bukan-email', videoUrl: 'https://youtu.be/abcdefghijk', province: 'Atlantis', consent: false, whatsapp: '123' });
    expect(res).toMatchObject({ ok: false, code: 'validation' });
    expect(Object.keys(res.fieldErrors).sort()).toEqual(['consent', 'email', 'province', 'videoUrl', 'whatsapp']);
    expect(res.fieldErrors.videoUrl).toBe('Gunakan tautan Google Drive (drive.google.com) ke video Anda');
    expect(register({ videoUrl: '' }).fieldErrors.videoUrl).toBe('Tautan video wajib diisi');
    expect(register({ videoUrl: undefined }).fieldErrors.videoUrl).toBe('Tautan video wajib diisi');
    expect(gas.rows()).toHaveLength(0);
  });

  it('esai tidak lagi diketik: isian teks "essay" dari klien lama diabaikan', () => {
    expect(register({ essay: 'teks esai lama' }).ok).toBe(true);
    expect(Object.values(gas.rows()[0])).not.toContain('teks esai lama');
  });

  it('berkas: tipe asli dicek dari magic bytes, bukan nama/klaim klien; ukuran dibatasi', () => {
    // PNG dikirim sebagai esai/CV → ditolak; PDF dikirim sebagai twibbon → ditolak
    const swapped = register({ files: validFiles({ essay: PNG_B64, innovation: PNG_B64, cv: PNG_B64, twibbon: PDF_B64 }) });
    expect(swapped.fieldErrors).toEqual({
      essay: 'Motivation letter harus berupa file PDF',
      innovation: 'Esai inovasi harus berupa file PDF',
      cv: 'CV harus berupa file PDF',
      twibbon: 'Bukti twibbon harus berupa gambar JPG, PNG, atau WebP',
    });
    // hilang: semua lima berkas wajib
    expect(register({ files: [] }).fieldErrors).toEqual({
      essay: 'Motivation letter wajib diunggah', innovation: 'Esai inovasi wajib diunggah', cv: 'CV wajib diunggah', twibbon: 'Bukti twibbon wajib diunggah', payment: 'Bukti pembayaran wajib diunggah',
    });
    expect(register({ files: validFiles().filter((f) => f.kind !== 'payment') }).fieldErrors).toEqual({ payment: 'Bukti pembayaran wajib diunggah' });
    // terlalu besar: CV > 1,5 MB, esai > 2 MB
    const big = (mb: number) => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(mb * 1024 * 1024, 1)]).toString('base64');
    expect(register({ files: validFiles({ cv: big(1.6) }) }).fieldErrors).toEqual({ cv: expect.stringMatching(/melebihi 1\.5 MB/) });
    expect(register({ files: validFiles({ essay: big(2.1) }) }).fieldErrors).toEqual({ essay: expect.stringMatching(/melebihi 2\.0 MB/) });
    expect(register({ files: validFiles({ innovation: big(2.1) }) }).fieldErrors).toEqual({ innovation: expect.stringMatching(/melebihi 2\.0 MB/) });
    expect(register({ files: validFiles().filter((f) => f.kind !== 'innovation') }).fieldErrors).toEqual({ innovation: 'Esai inovasi wajib diunggah' });
    // base64 tak valid
    expect(register({ files: validFiles({ cv: '%%%' }) }).fieldErrors.cv).toBe('CV tidak terbaca');
    // JPEG sah sebagai twibbon
    expect(register({ files: validFiles({ twibbon: JPG_B64 }) }).ok).toBe(true);
  });

  it('bukti pembayaran boleh gambar (JPG/PNG/WebP) atau PDF, bukan jenis lain', () => {
    const webp = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(40)]).toString('base64');
    const cases: [string, string, boolean][] = [['PDF', PDF_B64, true], ['PNG', PNG_B64, true], ['JPG', JPG_B64, true], ['WebP', webp, true], ['teks', Buffer.from('bukan berkas gambar').toString('base64'), false]];
    cases.forEach(([name, b64, ok], i) => {
      const res = register({ email: `bayar${i}@example.com`, files: validFiles({ payment: b64 }) });
      expect(res.ok, name).toBe(ok);
      if (!ok) expect(res.fieldErrors.payment).toBe('Bukti pembayaran harus berupa gambar JPG, PNG, WebP, atau file PDF');
    });
  });

  it('total unggahan dibatasi MAX_TOTAL_UPLOAD_MB (bawaan 9,5 MB) walau tiap berkas di bawah batasnya', () => {
    const pdf = (mb: number) => Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(mb * 1024 * 1024, 1)]).toString('base64');
    // Kelima berkas tepat di bawah batas masing-masing: esai 2 + inovasi 2 + CV 1,5 + twibbon 2 + bayar 2 ≈ 9,5 MB → diterima
    const png2 = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(2 * 1024 * 1024 - 8, 7)]).toString('base64');
    const full = validFiles({ essay: pdf(2 - 0.001), innovation: pdf(2 - 0.001), cv: pdf(1.5 - 0.001), twibbon: png2, payment: pdf(2 - 0.001) });
    expect(register({ files: full }).ok).toBe(true);
    // Batas sedikit di bawah total berkas: badan permintaan masih muat, tetapi total berkas melebihi batas.
    gas.props.set('MAX_TOTAL_UPLOAD_MB', '9.4');
    expect(register({ email: 'lain@example.com', files: full }).fieldErrors).toEqual({ form: 'Total ukuran berkas melebihi 9.4 MB' });
    // Batas jauh lebih kecil: badan permintaan sudah ditolak lebih dulu.
    gas.props.set('MAX_TOTAL_UPLOAD_MB', '5');
    expect(register({ email: 'lain2@example.com', files: full })).toMatchObject({ ok: false, code: 'too_large' });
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

  it('sheet baru (33 kolom, 1000 baris) diperlebar otomatis', () => {
    expect(gas.sheet.maxCols).toBe(26);
    register();
    expect(gas.sheet.maxCols).toBeGreaterThanOrEqual(gas.ctx.COLUMNS.length);
    expect(gas.ctx.COLUMNS.length).toBe(33);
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

  it('menolak token palsu, rusak, kedaluwarsa (7 hari), dan milik baris yang tak ada', () => {
    register();
    const t = tokenOf(gas.outbox[0]);
    const [payload, sig] = t.split('.');
    expect(gas.call('verifyEmail', { token: payload + '.' + sig.slice(0, -2) + 'AA' })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('verifyEmail', { token: 'abc' })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('verifyEmail', {})).toMatchObject({ ok: false, code: 'invalid' });
    gas.advance(49 * 3600 * 1000);
    expect(gas.call('verifyEmail', { token: t }).ok).toBe(true); // 48 jam dulu kedaluwarsa; kini 7 hari
    gas.advance(-49 * 3600 * 1000);
    gas.advance(7 * 24 * 3600 * 1000 + 1000);
    expect(gas.call('verifyEmail', { token: t })).toMatchObject({ ok: false, code: 'expired', status: 'expired' });
    // token sah untuk ID yang tidak ada di sheet
    gas.advance(-(7 * 24 * 3600 * 1000 + 1000));
    gas.sheet.deleteRow(2);
    expect(gas.call('verifyEmail', { token: t })).toMatchObject({ ok: false, code: 'invalid' });
  });

  it('token lama tanpa penanda email (terbitan sebelum pembaruan) tetap diterima', () => {
    const id = register().data.id;
    const legacy = gas.ctx.signToken_('verify', { rid: id }, 3600);
    expect(gas.call('verifyEmail', { token: legacy })).toMatchObject({ ok: true, data: { status: 'verified', id } });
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

describe('Tanda terima pendaftar & status verifikasi', () => {
  const tokenOf = (mail: { body: string }) => new URL(gas.verifyLinkFrom(mail as any)).searchParams.get('token')!;

  it('pendaftaran mengembalikan tanda terima; tanda terima dan tautan email tidak bisa saling menggantikan', () => {
    const res = register();
    expect(typeof res.data.receipt).toBe('string');
    const t = tokenOf(gas.outbox[0]);
    expect(gas.call('verifyEmail', { token: res.data.receipt })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('verificationStatus', { receipt: t })).toMatchObject({ ok: false, code: 'invalid_receipt' });
    expect(gas.call('poll', {}, res.data.receipt)).toMatchObject({ ok: false, code: 'unauthorized' });
  });

  it('status berubah menjadi terverifikasi seketika setelah tautan dibuka (di perangkat lain)', () => {
    const { receipt } = register().data;
    expect(gas.call('verificationStatus', { receipt })).toMatchObject({ ok: true, data: { verified: false } });
    gas.call('verifyEmail', { token: tokenOf(gas.outbox[0]) });
    expect(gas.call('verificationStatus', { receipt })).toMatchObject({ ok: true, data: { verified: true } });
  });

  it('polling ringan: status menunggu dijawab dari cache, tanpa membaca sheet', () => {
    const { receipt } = register().data;
    gas.call('verificationStatus', { receipt });
    let reads = 0;
    const real = gas.sheet.getRange.bind(gas.sheet);
    gas.sheet.getRange = ((...a: Parameters<typeof real>) => (reads++, real(...a))) as typeof real;
    for (let i = 0; i < 5; i++) gas.call('verificationStatus', { receipt });
    expect(reads).toBe(0);
    // Cache menunggu hanya 2 menit: ubahan manual di sheet (panitia menandai "Ya") tetap terbaca.
    gas.sheet.getRange = real;
    gas.sheet.write(2, gas.ctx.colIndex_('emailVerified'), 'Ya');
    gas.advance(121_000);
    expect(gas.call('verificationStatus', { receipt }).data.verified).toBe(true);
  });

  it('tanda terima palsu/kedaluwarsa ditolak; baris yang dihapus = tidak ditemukan', () => {
    const { receipt } = register().data;
    const [payload, sig] = receipt.split('.');
    expect(gas.call('verificationStatus', { receipt: payload + '.' + sig.slice(0, -2) + 'AA' })).toMatchObject({ ok: false, code: 'invalid_receipt' });
    expect(gas.call('verificationStatus', {})).toMatchObject({ ok: false, code: 'invalid_receipt' });
    gas.advance(31 * 24 * 3600 * 1000);
    expect(gas.call('verificationStatus', { receipt })).toMatchObject({ ok: false, code: 'invalid_receipt' });
    gas.advance(-31 * 24 * 3600 * 1000);
    gas.sheet.deleteRow(2);
    gas.advance(121_000); // lewati cache menunggu
    expect(gas.call('verificationStatus', { receipt })).toMatchObject({ ok: false, code: 'not_found' });
  });
});

describe('Kirim ulang untuk pemegang bukti (tanda terima / tautan email)', () => {
  const tokenOf = (mail: { body: string }) => new URL(gas.verifyLinkFrom(mail as any)).searchParams.get('token')!;

  it('tanda terima: kirim ulang ke email terdaftar saja, jawaban jujur dengan email tersamar, jeda 60 detik', () => {
    const { receipt } = register().data;
    gas.outbox.length = 0;
    // email awal baru saja dikirim: jeda sudah berlaku
    expect(gas.call('resendVerification', { receipt })).toMatchObject({ ok: false, code: 'rate', retryAfter: expect.any(Number) });
    gas.advance(61_000);
    const res = gas.call('resendVerification', { receipt });
    expect(res).toMatchObject({ ok: true, data: { sent: true, email: 'b***i@example.com', retryAfter: 60 } });
    expect(gas.outbox).toHaveLength(1);
    expect(gas.outbox[0].to).toBe('budi@example.com');
    expect(gas.rows()[0].emailStatus).toMatch(/^Terkirim ulang /);
    const again = gas.call('resendVerification', { receipt });
    expect(again).toMatchObject({ ok: false, code: 'rate' });
    expect(again.retryAfter).toBeGreaterThan(0);
    expect(again.retryAfter).toBeLessThanOrEqual(60);
  });

  it('tautan di email yang sudah kedaluwarsa cukup untuk meminta tautan baru; tautan palsu tidak', () => {
    register();
    const old = tokenOf(gas.outbox[0]);
    gas.advance(8 * 24 * 3600 * 1000);
    expect(gas.call('verifyEmail', { token: old })).toMatchObject({ ok: false, code: 'expired' });
    gas.outbox.length = 0;
    expect(gas.call('resendVerification', { token: old })).toMatchObject({ ok: true, data: { sent: true } });
    expect(gas.outbox).toHaveLength(1);
    const fresh = tokenOf(gas.outbox[0]);
    expect(gas.call('verifyEmail', { token: fresh })).toMatchObject({ ok: true, data: { status: 'verified' } });
    const [p, sig] = old.split('.');
    expect(gas.call('resendVerification', { token: p + '.' + sig.slice(0, -2) + 'AA' })).toMatchObject({ ok: false, code: 'invalid' });
    expect(gas.call('resendVerification', { token: 'abc' })).toMatchObject({ ok: false, code: 'invalid' });
  });

  it('sudah terverifikasi: tidak mengirim email, dijawab "already"', () => {
    const { receipt } = register().data;
    gas.call('verifyEmail', { token: tokenOf(gas.outbox[0]) });
    gas.outbox.length = 0;
    gas.advance(61_000);
    expect(gas.call('resendVerification', { receipt })).toMatchObject({ ok: true, data: { sent: false, status: 'already' } });
    expect(gas.outbox).toHaveLength(0);
  });

  it('dibatasi lima kali per pendaftar dalam jendela 6 jam', () => {
    const { receipt } = register().data;
    gas.outbox.length = 0;
    for (let i = 0; i < 5; i++) {
      gas.advance(61_000);
      expect(gas.call('resendVerification', { receipt }).ok, `kirim ${i + 1}`).toBe(true);
    }
    gas.advance(61_000);
    expect(gas.call('resendVerification', { receipt })).toMatchObject({ ok: false, code: 'rate' });
    expect(gas.outbox).toHaveLength(5);
  });

  it('kuota email tersisa dicadangkan: kirim ulang publik berhenti, pendaftaran baru tetap bisa mengirim', () => {
    const { receipt } = register().data;
    gas.outbox.length = 0;
    gas.advance(61_000);
    gas.state.mailQuota = 20;
    expect(gas.call('resendVerification', { receipt })).toMatchObject({ ok: false, code: 'rate' });
    expect(gas.call('resendVerification', { email: 'budi@example.com' })).toMatchObject({ ok: false, code: 'rate' });
    expect(register({ email: 'baru@example.com' }).data.emailSent).toBe(true);
  });

  it('email gagal terkirim: pesan ramah, status "Gagal" tercatat di sheet, bisa dicoba lagi', () => {
    const { receipt } = register().data;
    gas.advance(61_000);
    gas.state.mailQuota = 21;
    const realSend = gas.ctx.MailApp.sendEmail;
    gas.ctx.MailApp.sendEmail = () => {
      throw new Error('Service invoked too many times for one day: email');
    };
    const res = gas.call('resendVerification', { receipt });
    expect(res).toMatchObject({ ok: false, code: 'email_failed' });
    expect(res.error).not.toMatch(/Service invoked/);
    expect(gas.rows()[0].emailStatus).toMatch(/^Gagal: /);
    gas.ctx.MailApp.sendEmail = realSend;
  });

  it('jalur lama lewat email yang diketik tetap generik dan memakai tautan terikat email', () => {
    register();
    gas.outbox.length = 0;
    gas.advance(61_000);
    const res = gas.call('resendVerification', { email: 'budi@example.com' });
    expect(res).toEqual(gas.call('resendVerification', { email: 'tidak-ada@example.com' }));
    expect(gas.call('verifyEmail', { token: tokenOf(gas.outbox[0]) }).ok).toBe(true);
  });
});

describe('Ganti email sebelum terverifikasi', () => {
  const tokenOf = (mail: { body: string }) => new URL(gas.verifyLinkFrom(mail as any)).searchParams.get('token')!;

  it('mengganti email, mengirim tautan baru ke alamat baru, dan mematikan tautan lama', () => {
    const { receipt, id } = register({ email: 'budi@gmial.com' }).data;
    const oldToken = tokenOf(gas.outbox[0]);
    gas.outbox.length = 0;
    const before = gas.call('poll', {}, sessionOf()).data.rev;
    const res = gas.call('changeEmail', { receipt, email: '  Budi@Gmail.com ' });
    expect(res).toMatchObject({ ok: true, data: { email: 'budi@gmail.com', sent: true, retryAfter: 60 } });
    expect(gas.rows()[0]).toMatchObject({ email: 'budi@gmail.com', emailVerified: 'Belum', status: 'Menunggu Verifikasi Email' });
    expect(gas.rows()[0].emailStatus).toMatch(/^Terkirim \(email diganti\) /);
    expect(gas.outbox).toHaveLength(1);
    expect(gas.outbox[0].to).toBe('budi@gmail.com');
    expect(gas.call('poll', { rev: before }, sessionOf()).data.changed).toBe(true);

    // tautan ke alamat lama (mungkin milik orang lain) tidak boleh memverifikasi
    expect(gas.call('verifyEmail', { token: oldToken })).toMatchObject({ ok: false, code: 'replaced', status: 'replaced' });
    expect(gas.rows()[0].emailVerified).toBe('Belum');
    gas.advance(61_000);
    expect(gas.call('resendVerification', { token: oldToken })).toMatchObject({ ok: false, code: 'replaced' });
    expect(gas.call('verifyEmail', { token: tokenOf(gas.outbox[0]) })).toMatchObject({ ok: true, data: { status: 'verified', id } });
    expect(gas.rows()[0].emailVerified).toBe('Ya');
  });

  it('email baru dipakai pendaftar lain ditolak; format salah ditolak; email sama = kirim ulang biasa', () => {
    register({ email: 'a@example.com' });
    const b = register({ email: 'b@example.com' }).data;
    gas.outbox.length = 0;
    expect(gas.call('changeEmail', { receipt: b.receipt, email: 'A@example.com' })).toMatchObject({ ok: false, code: 'duplicate', fieldErrors: { email: expect.any(String) } });
    expect(gas.call('changeEmail', { receipt: b.receipt, email: 'bukan-email' })).toMatchObject({ ok: false, code: 'validation' });
    expect(gas.call('changeEmail', { receipt: b.receipt, email: 'x'.repeat(200) + '@example.com' })).toMatchObject({ ok: false, code: 'validation' });
    expect(gas.rows().map((r) => r.email)).toEqual(['a@example.com', 'b@example.com']);
    gas.advance(61_000);
    expect(gas.call('changeEmail', { receipt: b.receipt, email: 'b@example.com' })).toMatchObject({ ok: true, data: { email: 'b@example.com', sent: true } });
    expect(gas.outbox).toHaveLength(1);
  });

  it('tidak bisa mengganti email yang sudah terverifikasi, atau tanpa tanda terima yang sah', () => {
    const { receipt } = register().data;
    expect(gas.call('changeEmail', { email: 'baru@example.com' })).toMatchObject({ ok: false, code: 'invalid_receipt' });
    expect(gas.call('changeEmail', { receipt: tokenOf(gas.outbox[0]), email: 'baru@example.com' })).toMatchObject({ ok: false, code: 'invalid_receipt' });
    gas.call('verifyEmail', { token: tokenOf(gas.outbox[0]) });
    expect(gas.call('changeEmail', { receipt, email: 'baru@example.com' })).toMatchObject({ ok: false, code: 'conflict_state' });
    expect(gas.rows()[0].email).toBe('budi@example.com');
  });

  it('pengiriman ke alamat baru gagal: email tetap tersimpan, jawaban sent:false, bisa kirim ulang', () => {
    const { receipt } = register().data;
    gas.outbox.length = 0;
    const realSend = gas.ctx.MailApp.sendEmail;
    gas.ctx.MailApp.sendEmail = () => {
      throw new Error('gagal kirim');
    };
    expect(gas.call('changeEmail', { receipt, email: 'baru@example.com' })).toMatchObject({ ok: true, data: { email: 'baru@example.com', sent: false } });
    expect(gas.rows()[0]).toMatchObject({ email: 'baru@example.com' });
    expect(gas.rows()[0].emailStatus).toMatch(/^Gagal: /);
    gas.ctx.MailApp.sendEmail = realSend;
    gas.advance(61_000);
    expect(gas.call('resendVerification', { receipt })).toMatchObject({ ok: true, data: { sent: true, email: 'b***u@example.com' } });
    expect(gas.outbox[0].to).toBe('baru@example.com');
  });

  it('dibatasi lima penggantian per jendela 6 jam; tidak memegang lock bersarang', () => {
    const { receipt } = register().data;
    for (let i = 0; i < 5; i++) expect(gas.call('changeEmail', { receipt, email: `e${i}@example.com` }).ok, `ganti ${i + 1}`).toBe(true);
    expect(gas.call('changeEmail', { receipt, email: 'e9@example.com' })).toMatchObject({ ok: false, code: 'rate' });
    expect(gas.state.lockHeld).toBe(false);
  });
});

describe('Kirim ulang massal untuk email awal yang gagal (menu Spreadsheet)', () => {
  it('hanya yang belum terverifikasi dan berstatus "Gagal"; berhenti saat kuota habis', () => {
    gas.state.mailQuota = 0;
    register({ email: 'a@example.com' });
    register({ email: 'b@example.com' });
    gas.state.mailQuota = 100;
    register({ email: 'c@example.com' }); // terkirim normal
    expect(gas.rows().map((r) => /^Gagal/.test(r.emailStatus))).toEqual([true, true, false]);

    gas.state.mailQuota = 1;
    expect(gas.ctx.resendFailedVerifications_()).toEqual({ sent: 1, failed: 0, stopped: true });
    gas.state.mailQuota = 50;
    gas.outbox.length = 0;
    expect(gas.ctx.resendFailedVerifications_()).toEqual({ sent: 1, failed: 0, stopped: false });
    expect(gas.outbox.map((m) => m.to)).toEqual(['b@example.com']);
    expect(gas.rows().map((r) => r.emailStatus.split(' ')[0])).toEqual(['Terkirim', 'Terkirim', 'Terkirim']);
    expect(gas.ctx.resendFailedVerifications_()).toEqual({ sent: 0, failed: 0, stopped: false });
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

  it('get: detail pendaftar memuat tautan berkas & video; ringan bila rev sama', () => {
    const got = gas.call('get', { id }, s).data;
    expect(got.changed).toBe(true);
    expect(got.registration).toMatchObject({ id, videoUrl: VIDEO_URL });
    for (const key of ['essayUrl', 'innovationUrl', 'cvUrl', 'twibbonUrl', 'paymentUrl']) expect(got.registration[key], key).toContain('drive.google.com/file/d/');
    expect(gas.call('get', { id, rev: got.rev }, s).data).toEqual({ rev: got.rev, changed: false });
    expect(gas.call('get', { id: 'NFL26-ZZZZZZ' }, s)).toMatchObject({ ok: false, code: 'not_found' });
    expect(gas.call('get', { id: '../etc' }, s)).toMatchObject({ ok: false, code: 'validation' });
  });

  it('review: nilai, total dihitung server, status otomatis "Sedang Direview", rev naik', () => {
    gas.call('verifyEmail', { token: new URL(gas.verifyLinkFrom(gas.outbox[0])).searchParams.get('token') });
    const before = gas.call('poll', {}, s).data;
    const reg = before.registrations[0];
    const res = gas.call('review', { id, expectedUpdatedAt: reg.updatedAt, patch: { scoreEssay: 9, scoreLeadership: 10, scoreContribution: 7, status: 'Menunggu Review', notes: 'Bagus' } }, s);
    expect(res.ok).toBe(true);
    expect(res.data.registration).toMatchObject({ scoreEssay: 9, scoreLeadership: 10, scoreContribution: 7, totalScore: 26, status: 'Sedang Direview', notes: 'Bagus', reviewedBy: 'Reviewer Satu' });
    expect(gas.rows()[0]).toMatchObject({ totalScore: 26, status: 'Sedang Direview' });
    expect(typeof gas.rows()[0].scoreEssay).toBe('number');
    expect(gas.call('poll', { rev: before.rev }, s).data.changed).toBe(true);
  });

  it('review: skor maksimum 10/10/10 = 30 (MAX_TOTAL_SCORE) dan minimum 1/1/1 = 3', () => {
    expect(gas.call('review', { id, patch: { scoreEssay: 10, scoreLeadership: 10, scoreContribution: 10 } }, s).data.registration.totalScore).toBe(30);
    expect(gas.ctx.MAX_TOTAL_SCORE).toBe(30);
    expect(gas.call('review', { id, patch: { scoreEssay: 1, scoreLeadership: 1, scoreContribution: 1 } }, s).data.registration.totalScore).toBe(3);
  });

  it('review: patch parsial tidak menghapus skor lain; null menghapus skor; total null bila semua kosong', () => {
    gas.call('review', { id, patch: { scoreEssay: 4, scoreLeadership: 8 } }, s);
    const a = gas.call('review', { id, patch: { scoreContribution: 2 } }, s).data.registration;
    expect([a.scoreEssay, a.scoreLeadership, a.scoreContribution, a.totalScore]).toEqual([4, 8, 2, 14]);
    const b = gas.call('review', { id, patch: { scoreEssay: null } }, s).data.registration;
    expect([b.scoreEssay, b.totalScore]).toEqual([null, 10]);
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
    gas.call('review', { id, patch: { scoreEssay: 9 } }, s);
    const res = gas.call('review', { id, expectedUpdatedAt: stale, patch: { scoreEssay: 1 } }, s);
    expect(res).toMatchObject({ ok: false, code: 'conflict', conflict: true });
    expect(res.registration.scoreEssay).toBe(9);
    expect(gas.rows()[0].scoreEssay).toBe(9);
  });

  it('review: validasi patch (skor 1–10 bulat, status sah, kunci tak dikenal ditolak, catatan ≤ 4000)', () => {
    const bad = (patch: unknown) => gas.call('review', { id, patch }, s);
    for (const patch of [{ scoreEssay: 11 }, { scoreLeadership: 100 }, { scoreEssay: 0 }, { scoreContribution: -3 }, { scoreEssay: 2.5 }, { scoreEssay: '3' }, { status: 'Hebat' }, { notes: 'x'.repeat(4001) }, { fullName: 'Hack' }, { id: 'NFL26-AAAAAA' }, [], null, 'x']) {
      expect(bad(patch)).toMatchObject({ ok: false, code: 'validation' });
    }
    expect(bad({ notes: 'x'.repeat(4000) }).ok).toBe(true);
    expect(bad({ status: 'Lolos' }).ok).toBe(true);
    for (const n of [1, 5, 6, 10]) expect(bad({ scoreEssay: n }).ok, String(n)).toBe(true); // 6–10 dulu ditolak (skala 1–5)
  });

  it('review: catatan reviewer berawalan = tetap teks (bukan rumus)', () => {
    gas.call('review', { id, patch: { notes: '=IMPORTXML("http://evil")' } }, s);
    expect(gas.sheet.grid.flat().filter((c) => c.formula)).toHaveLength(0);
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
  it('mengembalikan base64 + MIME sebenarnya untuk kelima berkas; kind tak sah ditolak', () => {
    const id = register().data.id;
    const s = sessionOf();
    const get = (kind: string) => gas.call('getFile', { id, kind }, s);
    for (const [kind, label] of [['essay', 'Motivation Letter'], ['innovation', 'Esai Inovasi'], ['cv', 'CV']]) {
      const f = get(kind).data;
      expect(f.mime, kind).toBe('application/pdf');
      expect(Buffer.from(f.base64, 'base64').subarray(0, 5).toString()).toBe('%PDF-');
      expect(f.filename).toContain(label);
    }
    const tw = get('twibbon').data;
    expect(tw.mime).toBe('image/png');
    expect(Buffer.from(tw.base64, 'base64')[0]).toBe(0x89);
    const pay = get('payment').data;
    expect(pay.mime).toBe('image/jpeg');
    expect(pay.filename).toContain('Bukti Pembayaran');
    expect(Buffer.from(pay.base64, 'base64')[0]).toBe(0xff);
    for (const bad of ['video', 'folder', '', null, ['cv'], 'constructor']) expect(get(bad as string)).toMatchObject({ ok: false, code: 'validation' });
    expect(gas.call('getFile', { id: 'NFL26-ZZZZZZ', kind: 'cv' }, s)).toMatchObject({ ok: false, code: 'not_found' });
  });

  it('berkas yang tak tercatat (mis. pendaftar lama tanpa bukti pembayaran) → not_found, bukan galat server', () => {
    const id = register().data.id;
    const row = 2;
    gas.sheet.write(row, gas.ctx.colIndex_('paymentUrl'), '');
    expect(gas.call('getFile', { id, kind: 'payment' }, sessionOf())).toMatchObject({ ok: false, code: 'not_found' });
  });

  it('pendaftar lama: esai berupa Google Docs ditampilkan sebagai PDF', () => {
    const id = register().data.id;
    const docId = 'LEGACYDOC' + 'x'.repeat(20);
    gas.files.set(docId, { id: docId, name: 'Motivation Letter - Budi', mime: 'application/vnd.google-apps.document', bytes: Buffer.alloc(0) });
    gas.sheet.write(2, gas.ctx.colIndex_('essayUrl'), `https://docs.google.com/document/d/${docId}/edit`);
    const f = gas.call('getFile', { id, kind: 'essay' }, sessionOf());
    expect(f.ok).toBe(true);
    expect(f.data.mime).toBe('application/pdf');
    expect(f.data.filename).toMatch(/\.pdf$/);
    expect(Buffer.from(f.data.base64, 'base64').subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('baris lama tanpa kolom baru (Link Video / Bukti Pembayaran kosong) tetap terbaca di poll', () => {
    const id = register().data.id;
    gas.sheet.write(2, gas.ctx.colIndex_('videoUrl'), '');
    gas.sheet.write(2, gas.ctx.colIndex_('paymentUrl'), '');
    const reg = gas.call('poll', {}, sessionOf()).data.registrations.find((r: { id: string }) => r.id === id);
    expect(reg).toMatchObject({ videoUrl: '', paymentUrl: '' });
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
  it('permintaan di atas batas (total unggahan ×4/3 + 0,5 MB ≈ 13,2 MB) ditolak sebelum diproses', () => {
    expect(gas.raw(JSON.stringify({ action: 'getConfig', pad: 'x'.repeat(12 * 1024 * 1024) })).ok).toBe(true);
    expect(gas.raw(JSON.stringify({ action: 'getConfig', pad: 'x'.repeat(14 * 1024 * 1024) }))).toMatchObject({ ok: false, code: 'too_large' });
    gas.props.set('MAX_TOTAL_UPLOAD_MB', '3.5'); // batas mengikuti pengaturan: 3,5 × 4/3 + 0,5 ≈ 5,2 MB
    expect(gas.raw(JSON.stringify({ action: 'getConfig', pad: 'x'.repeat(6 * 1024 * 1024) }))).toMatchObject({ ok: false, code: 'too_large' });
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
    for (const a of ['getConfig', 'register', 'verifyEmail', 'resendVerification', 'verificationStatus', 'changeEmail', 'panitiaLogin', 'poll']) {
      expect(typeof gas.call(a, {}).ok).toBe('boolean');
    }
  });
});
