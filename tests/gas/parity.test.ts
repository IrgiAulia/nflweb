/**
 * Kontrak antara Code.gs (server) dan kode TypeScript situs (validasi di browser, tipe, kolom).
 * Bila salah satu sisi berubah tanpa sisi lain, tes di sini gagal.
 */
import { describe, expect, it } from 'vitest';
import { FILE_RULES, sniffMime } from '@/lib/registration/files';
import { ESSAY_MAX_WORDS, ESSAY_MIN_WORDS, GRADES, POSITIONS, registrationSchema } from '@/lib/registration/schema';
import { MAX_TOTAL_SCORE, STATUSES, FINAL_STATUSES, computeTotal, type Registration } from '@/lib/registration/types';
import { PROVINCE_REGION } from '@/lib/regions';
import { createGas, JPG_B64, PDF_B64, PNG_B64, words } from './harness';

const gas = createGas();
const g = gas.ctx;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Menambah/menghapus field di `Registration` membuat objek ini gagal dikompilasi → ingat memperbarui Code.gs. */
const REGISTRATION_KEYS: Record<keyof Registration, true> = {
  id: true, createdAt: true, fullName: true, email: true, whatsapp: true, instagram: true, schoolName: true, city: true, province: true,
  region: true, grade: true, orgName: true, orgPosition: true, orgTerm: true, folderUrl: true, essayUrl: true, cvUrl: true, twibbonUrl: true,
  emailVerified: true, verifiedAt: true, emailStatus: true, scoreEssay: true, scoreLeadership: true, scoreContribution: true, totalScore: true,
  status: true, notes: true, reviewedBy: true, updatedAt: true, decisionEmailSentAt: true,
};

/** URUTAN & JUDUL KOLOM adalah kontrak dengan sheet yang sudah berisi data (docs/SETUP-GOOGLE.md). Tambah kolom baru hanya di AKHIR. */
const HEADERS = [
  'ID', 'Waktu Daftar', 'Nama Lengkap', 'Email', 'WhatsApp', 'Instagram', 'Sekolah', 'Kota/Kabupaten', 'Provinsi', 'Wilayah', 'Kelas', 'Organisasi',
  'Jabatan', 'Masa Jabatan', 'Link Folder', 'Link Esai (Docs)', 'Link CV', 'Link Twibbon', 'Email Terverifikasi', 'Waktu Verifikasi',
  'Status Email Verifikasi', 'Skor Esai', 'Skor Kepemimpinan', 'Skor Kontribusi', 'Total Skor', 'Status Seleksi', 'Catatan Reviewer', 'Direview Oleh',
  'Diperbarui Pada', 'Email Hasil Terkirim',
];

describe('konstanta', () => {
  it('kolom sheet: setiap field Registration punya kolom, urutan & judul tidak berubah', () => {
    const cols = clone(g.COLUMNS) as [string, string][];
    expect(cols.map((c) => c[0]).sort()).toEqual(Object.keys(REGISTRATION_KEYS).sort());
    expect(cols.map((c) => c[1])).toEqual(HEADERS);
  });
  it('computeTotal sama dengan TS', () => {
    const cases: [number | null, number | null, number | null][] = [[null, null, null], [4, 5, 3], [4, null, null], [null, 2, null], [1, 1, 1]];
    for (const [a, b, c] of cases) expect(g.computeTotal_(a, b, c)).toBe(computeTotal(a, b, c));
  });
  it('status, status final, kelas, jabatan, batas esai, skor maksimum', () => {
    expect(clone(g.STATUSES)).toEqual([...STATUSES]);
    expect(clone(g.FINAL)).toEqual([...FINAL_STATUSES]);
    expect(clone(g.GRADES)).toEqual([...GRADES]);
    expect(clone(g.POSITIONS)).toEqual([...POSITIONS]);
    expect([g.ESSAY_MIN_WORDS, g.ESSAY_MAX_WORDS, g.MAX_TOTAL_SCORE]).toEqual([ESSAY_MIN_WORDS, ESSAY_MAX_WORDS, MAX_TOTAL_SCORE]);
  });
  it('peta provinsi → wilayah', () => {
    expect(clone(g.PROVINCE_REGION)).toEqual(PROVINCE_REGION);
  });
  it('aturan berkas (jenis & batas ukuran)', () => {
    for (const kind of ['cv', 'twibbon'] as const) {
      expect(g.FILE_RULES[kind].maxBytes).toBe(FILE_RULES[kind].maxBytes);
      expect(clone(g.FILE_RULES[kind].mimes)).toEqual(FILE_RULES[kind].mimes);
      expect(g.FILE_RULES[kind].label).toBe(FILE_RULES[kind].label);
    }
  });
});

describe('sniffMime', () => {
  const cases: [string, Buffer][] = [
    ['pdf', Buffer.from(PDF_B64, 'base64')],
    ['png', Buffer.from(PNG_B64, 'base64')],
    ['jpg', Buffer.from(JPG_B64, 'base64')],
    ['webp', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(10)])],
    ['teks', Buffer.from('halo dunia')],
    ['exe', Buffer.from([0x4d, 0x5a, 0x90, 0x00])],
    ['kosong', Buffer.alloc(0)],
    ['riff bukan webp', Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE')])],
  ];
  it.each(cases)('sama dengan implementasi TS untuk %s (termasuk byte >127 bertanda di GAS)', (_n, buf) => {
    const signedBytes = Array.from(buf, (b) => (b << 24) >> 24);
    expect(g.sniffMime_(signedBytes)).toBe(sniffMime(new Uint8Array(buf)));
  });
});

const base = {
  fullName: 'Budi Santoso',
  email: 'budi@example.com',
  whatsapp: '0812-3456-7890',
  instagram: 'https://www.instagram.com/budi.s/?hl=id',
  schoolName: 'SMA Negeri 1',
  city: 'Makassar',
  province: 'Sulawesi Selatan',
  grade: 'XII',
  orgName: 'OSIS',
  orgPosition: 'Ketua',
  orgTerm: '2025/2026',
  essay: words(450),
  consent: true,
};

describe('validasi pendaftaran: Code.gs ≡ zod', () => {
  const variants: [string, Record<string, unknown>][] = [
    ['valid', {}],
    ['nama pendek', { fullName: 'Bu' }],
    ['nama spasi', { fullName: '   ' }],
    ['nama 101 huruf', { fullName: 'a'.repeat(101) }],
    ['email salah', { email: 'a@b' }],
    ['email huruf besar', { email: ' BUDI@EXAMPLE.COM ' }],
    ['email titik ganda', { email: 'bu..di@example.com' }],
    ['email 161', { email: 'a'.repeat(150) + '@example.com' }],
    ['email kosong', { email: '' }],
    ['wa +62', { whatsapp: '+62 812 3456 7890' }],
    ['wa 62', { whatsapp: '6281234567890' }],
    ['wa pendek', { whatsapp: '0812' }],
    ['wa huruf', { whatsapp: 'abc' }],
    ['ig polos', { instagram: 'budi.s' }],
    ['ig @', { instagram: '@budi.s' }],
    ['ig buruk', { instagram: '@bu di' }],
    ['ig kosong', { instagram: '' }],
    ['provinsi salah', { province: 'Atlantis' }],
    ['provinsi proto', { province: 'constructor' }],
    ['kelas salah', { grade: 'IX' }],
    ['jabatan salah', { orgPosition: 'Anggota' }],
    ['masa jabatan pendek', { orgTerm: '25' }],
    ['esai 449', { essay: words(449) }],
    ['esai 800', { essay: words(800) }],
    ['esai 801', { essay: words(801) }],
    ['esai > 9000 huruf', { essay: Array.from({ length: 460 }, () => 'abcdefghijklmnopqrstuvwxyz').join(' ') }],
    ['tanpa persetujuan', { consent: false }],
    ['persetujuan string', { consent: 'true' }],
    ['banyak salah sekaligus', { fullName: '', email: 'x', whatsapp: '1', province: '', essay: 'pendek', consent: false }],
    ['tipe salah', { fullName: 123, email: null, essay: {} }],
  ];

  it.each(variants)('%s', (_name, over) => {
    const input = { ...base, ...over };
    const zod = registrationSchema.safeParse(input);
    const gs = clone(g.validateRegistration_(clone(input)));
    if (zod.success) {
      expect(gs.errors).toEqual({});
      const { consent, ...rest } = zod.data;
      void consent;
      expect(gs.values).toMatchObject(rest);
    } else {
      const zodErrors: Record<string, string> = {};
      for (const issue of zod.error.issues) {
        const key = String(issue.path[0]);
        if (!(key in zodErrors)) zodErrors[key] = issue.message;
      }
      expect(gs.errors).toEqual(zodErrors);
    }
  });
});
