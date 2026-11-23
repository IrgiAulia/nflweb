import { describe, expect, it } from 'vitest';
import { VIDEO_LINK_RE, normalizeWhatsapp, registrationSchema } from '@/lib/registration/schema';

const valid = {
  fullName: 'Budi Santoso',
  email: ' Budi@Example.com ',
  whatsapp: '0857-1111-2222',
  schoolName: 'SMAN 2 Makassar',
  grade: 'XII',
  orgName: 'OSIS SMAN 2',
  orgPosition: 'Ketua Umum',
  jacketSize: 'M',
  videoUrl: 'https://www.tiktok.com/@budi.s/video/7300000000000000000',
  folderUrl: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrSt?usp=sharing',
  consent: true,
};

describe('normalisasi', () => {
  it('menormalkan nomor WhatsApp ke 62…', () => {
    expect(normalizeWhatsapp('0857-1111-2222')).toBe('6285711112222');
    expect(normalizeWhatsapp('+62 857 1111 2222')).toBe('6285711112222');
    expect(normalizeWhatsapp('6285711112222')).toBe('6285711112222');
  });
});

describe('registrationSchema', () => {
  it('menerima data valid dan menormalkannya', () => {
    const r = registrationSchema.parse(valid);
    expect(r.email).toBe('budi@example.com');
    expect(r.whatsapp).toBe('6285711112222');
    expect(r.jacketSize).toBe('M');
    expect(registrationSchema.parse({ ...valid, jacketSize: undefined }).jacketSize).toBe(''); // opsional
  });
  it('esai tidak lagi diketik di formulir (berkas PDF), field essay diabaikan', () => {
    const r = registrationSchema.parse({ ...valid, essay: 'tidak dipakai' });
    expect('essay' in r).toBe(false);
  });
  it('tautan: layanan apa pun, asal URL http(s) yang valid', () => {
    for (const ok of [' https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrSt ', 'https://youtu.be/abcdefghijk', 'https://www.tiktok.com/@nfl/video/1', 'http://example.com/v.mp4']) {
      expect(registrationSchema.safeParse({ ...valid, videoUrl: ok }).success, ok).toBe(true);
    }
    for (const bad of ['', 'bukan tautan', 'ftp://example.com/v', 'https://', 'javascript:alert(1)']) {
      expect(registrationSchema.safeParse({ ...valid, videoUrl: bad }).success, bad).toBe(false);
    }
    expect(VIDEO_LINK_RE.test('https://youtu.be/abcdefghijk')).toBe(true);
  });
  it('menolak persetujuan kosong, kelas di luar daftar, jabatan kosong, tautan Drive pemberkasan kosong, WA bukan Indonesia', () => {
    expect(registrationSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, grade: 'VII' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, orgPosition: '' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, orgPosition: 'Sekretaris Umum' }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...valid, folderUrl: '' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, jacketSize: 'XXXXL' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, whatsapp: '+1 202 555 0100' }).success).toBe(false);
  });
});
