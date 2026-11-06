import { describe, expect, it } from 'vitest';
import { DRIVE_LINK_RE, normalizeInstagram, normalizeWhatsapp, registrationSchema } from '@/lib/registration/schema';
import { PROVINCES, regionOf } from '@/lib/regions';

const valid = {
  fullName: 'Budi Santoso',
  email: ' Budi@Example.com ',
  whatsapp: '0857-1111-2222',
  instagram: 'https://www.instagram.com/budi.s/?hl=id',
  schoolName: 'SMAN 2 Makassar',
  city: 'Makassar',
  province: 'Sulawesi Selatan',
  grade: 'XII',
  orgName: 'OSIS SMAN 2',
  orgPosition: 'Ketua',
  orgTerm: '2025/2026',
  videoUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?usp=sharing',
  consent: true,
};

describe('normalisasi', () => {
  it('menormalkan nomor WhatsApp ke 62…', () => {
    expect(normalizeWhatsapp('0857-1111-2222')).toBe('6285711112222');
    expect(normalizeWhatsapp('+62 857 1111 2222')).toBe('6285711112222');
    expect(normalizeWhatsapp('6285711112222')).toBe('6285711112222');
  });
  it('menormalkan akun Instagram dari URL atau handle', () => {
    expect(normalizeInstagram('https://instagram.com/budi.s/')).toBe('@budi.s');
    expect(normalizeInstagram('@nfl.ugm')).toBe('@nfl.ugm');
    expect(normalizeInstagram('nfl.ugm')).toBe('@nfl.ugm');
    expect(normalizeInstagram('')).toBe('');
  });
});

describe('registrationSchema', () => {
  it('menerima data valid dan menormalkannya', () => {
    const r = registrationSchema.parse(valid);
    expect(r.email).toBe('budi@example.com');
    expect(r.whatsapp).toBe('6285711112222');
    expect(r.instagram).toBe('@budi.s');
  });
  it('esai tidak lagi diketik di formulir (berkas PDF), field essay diabaikan', () => {
    const r = registrationSchema.parse({ ...valid, essay: 'tidak dipakai' });
    expect('essay' in r).toBe(false);
  });
  it('tautan video: hanya tautan Google Drive (https, drive.google.com) dengan ID', () => {
    expect(registrationSchema.safeParse({ ...valid, videoUrl: ' https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrSt ' }).success).toBe(true);
    for (const bad of ['', 'https://youtu.be/abcdefghijk', 'http://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view', 'https://drive.google.com.evil.example/file/d/1AbCdEfGhIjKlMnOpQrSt/view', 'https://drive.google.com/']) {
      expect(registrationSchema.safeParse({ ...valid, videoUrl: bad }).success, bad).toBe(false);
    }
    expect(DRIVE_LINK_RE.test('https://drive.google.com/file/u/0/d/1AbCdEfGhIjKlMnOpQrSt/view')).toBe(true);
  });
  it('menolak persetujuan kosong, provinsi/kelas/jabatan di luar daftar, WA bukan Indonesia', () => {
    expect(registrationSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, province: 'Atlantis' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, grade: 'VII' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, orgPosition: 'Presiden' }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, whatsapp: '+1 202 555 0100' }).success).toBe(false);
  });
});

describe('wilayah', () => {
  it('seluruh 38 provinsi terpetakan ke wilayah sesi Get To Know', () => {
    expect(PROVINCES).toHaveLength(38);
    for (const p of PROVINCES) expect(regionOf(p), p).not.toBe('');
  });
  it('contoh pemetaan', () => {
    expect(regionOf('Sulawesi Selatan')).toBe('Sulawesi & Papua');
    expect(regionOf('Bali')).toBe('Nusa Tenggara, Bali, dan Maluku');
    expect(regionOf('Jawa Timur')).toBe('Jawa');
  });
});
