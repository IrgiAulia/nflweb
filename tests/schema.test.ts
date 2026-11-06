import { describe, expect, it } from 'vitest';
import { countWords, normalizeInstagram, normalizeWhatsapp, registrationSchema } from '@/lib/registration/schema';
import { PROVINCES, regionOf } from '@/lib/regions';

const essay = (n: number) => Array.from({ length: n }, (_, i) => `kata${i}`).join(' ');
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
  essay: essay(500),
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
  it('menghitung kata', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('  satu   dua\ntiga ')).toBe(3);
  });
});

describe('registrationSchema', () => {
  it('menerima data valid dan menormalkannya', () => {
    const r = registrationSchema.parse(valid);
    expect(r.email).toBe('budi@example.com');
    expect(r.whatsapp).toBe('6285711112222');
    expect(r.instagram).toBe('@budi.s');
  });
  it('batas esai 450–800 kata (inklusif)', () => {
    expect(registrationSchema.safeParse({ ...valid, essay: essay(449) }).success).toBe(false);
    expect(registrationSchema.safeParse({ ...valid, essay: essay(450) }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...valid, essay: essay(800) }).success).toBe(true);
    expect(registrationSchema.safeParse({ ...valid, essay: essay(801) }).success).toBe(false);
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
