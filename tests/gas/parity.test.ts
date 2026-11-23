/**
 * Kontrak antara Code.gs (server) dan kode TypeScript situs (validasi di browser, tipe, kolom).
 * Bila salah satu sisi berubah tanpa sisi lain, tes di sini gagal.
 */
import { describe, expect, it } from 'vitest';
import { FILE_KINDS, FILE_RULES, sniffMime } from '@/lib/registration/files';
import { VIDEO_LINK_RE, GRADES, VIDEO_URL_MAX, registrationSchema } from '@/lib/registration/schema';
import { MAX_SCORE, MAX_TOTAL_SCORE, MIN_SCORE, STATUSES, FINAL_STATUSES, computeTotal, type Registration } from '@/lib/registration/types';
import { createGas, FOLDER_URL, JPG_B64, PDF_B64, PNG_B64, VIDEO_URL } from './harness';

const gas = createGas();
const g = gas.ctx;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/** Menambah/menghapus field di `Registration` membuat objek ini gagal dikompilasi → ingat memperbarui Code.gs. */
const REGISTRATION_KEYS: Record<keyof Registration, true> = {
  id: true, createdAt: true, fullName: true, email: true, whatsapp: true, instagram: true, schoolName: true, city: true, province: true,
  region: true, grade: true, orgName: true, orgPosition: true, orgTerm: true, folderUrl: true, essayUrl: true, cvUrl: true, twibbonUrl: true,
  scoreEssay: true, scoreLeadership: true, scoreContribution: true, totalScore: true,
  status: true, notes: true, reviewedBy: true, updatedAt: true, decisionEmailSentAt: true, videoUrl: true, paymentUrl: true, innovationUrl: true, jacketSize: true,
  motivationUrl: true, followIgUrl: true, followTiktokUrl: true, repostUrl: true,
};

/** URUTAN & JUDUL KOLOM adalah kontrak dengan sheet yang sudah berisi data (docs/SETUP-GOOGLE.md). Tambah kolom baru hanya di AKHIR. */
const HEADERS = [
  'ID', 'Waktu Daftar', 'Nama Lengkap', 'Email', 'WhatsApp', '(tidak dipakai) Instagram', 'Asal Sekolah', '(tidak dipakai) Kota/Kabupaten', '(tidak dipakai) Provinsi', '(tidak dipakai) Wilayah', 'Kelas', 'Nama Organisasi',
  'Jabatan di Organisasi', '(tidak dipakai) Masa Jabatan', 'Link Google Drive Pemberkasan', 'Link Esai (PDF)', 'Link CV', 'Link Twibbon', '(tidak dipakai) Email Terverifikasi', '(tidak dipakai) Waktu Verifikasi',
  '(tidak dipakai) Status Email Verifikasi', 'Skor Esai', 'Skor Kepemimpinan', 'Skor Kontribusi', 'Total Skor', 'Status Seleksi', 'Catatan Reviewer', 'Direview Oleh',
  'Diperbarui Pada', 'Email Hasil Terkirim', 'Link Video TikTok', 'Link Bukti Pembayaran', '(tidak dipakai) Link Esai Inovasi (PDF)', 'Ukuran Jaket',
  'Link Motivation Letter (PDF)', 'Link Bukti Follow Instagram', 'Link Bukti Follow TikTok', 'Link Bukti Repost Poster',
];

describe('konstanta', () => {
  it('kolom sheet: setiap field Registration punya kolom, urutan & judul tidak berubah', () => {
    const cols = clone(g.COLUMNS) as [string, string][];
    const LEGACY = ['emailVerified', 'verifiedAt', 'emailStatus']; // kolom lama (verifikasi email dihapus): tetap ada di sheet agar kolom lain tidak bergeser
    // Kolom lain yang tak diisi formulir baru juga tetap ada (Instagram, kota, provinsi, wilayah, masa jabatan, esai inovasi).
    expect(cols.map((c) => c[0]).filter((k) => !LEGACY.includes(k)).sort()).toEqual(Object.keys(REGISTRATION_KEYS).sort());
    expect(cols.map((c) => c[1])).toEqual(HEADERS);
  });
  it('computeTotal sama dengan TS', () => {
    const cases: [number | null, number | null, number | null][] = [[null, null, null], [4, 5, 3], [10, 9, 8], [4, null, null], [null, 2, null], [1, 1, 1]];
    for (const [a, b, c] of cases) expect(g.computeTotal_(a, b, c)).toBe(computeTotal(a, b, c));
  });
  it('status, status final, kelas, rentang skor 1–10, batas tautan video', () => {
    expect(clone(g.STATUSES)).toEqual([...STATUSES]);
    expect(clone(g.FINAL)).toEqual([...FINAL_STATUSES]);
    expect(clone(g.GRADES)).toEqual([...GRADES]);
    expect([g.MIN_SCORE, g.MAX_SCORE, g.MAX_TOTAL_SCORE, g.VIDEO_URL_MAX]).toEqual([MIN_SCORE, MAX_SCORE, MAX_TOTAL_SCORE, VIDEO_URL_MAX]);
    expect([MIN_SCORE, MAX_SCORE, MAX_TOTAL_SCORE]).toEqual([1, 10, 30]);
    expect(g.VIDEO_LINK_RE.source).toBe(VIDEO_LINK_RE.source);
  });
  it('aturan berkas (jenis & batas ukuran)', () => {
    expect(clone(g.FILE_KINDS)).toEqual(FILE_KINDS);
    expect(Object.keys(clone(g.FILE_RULES)).sort()).toEqual([...FILE_KINDS].sort());
    for (const kind of FILE_KINDS) {
      expect(g.FILE_RULES[kind].maxBytes).toBe(FILE_RULES[kind].maxBytes);
      expect(clone(g.FILE_RULES[kind].mimes)).toEqual(FILE_RULES[kind].mimes);
      expect(g.FILE_RULES[kind].label).toBe(FILE_RULES[kind].label);
      expect(g.FILE_RULES[kind].typeMessage).toBe(FILE_RULES[kind].typeMessage);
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
  schoolName: 'SMA Negeri 1',
  grade: 'XII',
  orgName: 'OSIS',
  orgPosition: 'Ketua Umum',
  videoUrl: VIDEO_URL,
  folderUrl: FOLDER_URL,
  jacketSize: 'L',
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
    ['kelas salah', { grade: 'IX' }],
    ['jabatan bebas', { orgPosition: 'Sekretaris Umum OSIS' }],
    ['jabatan kosong', { orgPosition: '' }],
    ['jabatan 101', { orgPosition: 'a'.repeat(101) }],
    ['folder: kosong', { folderUrl: '' }],
    ['folder: bukan URL', { folderUrl: 'folder saya' }],
    ['folder: Drive', { folderUrl: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrSt?usp=sharing' }],
    ['folder: 301 karakter', { folderUrl: 'https://drive.google.com/drive/folders/' + 'a'.repeat(262) }],
    ['jaket XL', { jacketSize: 'XL' }],
    ['jaket salah', { jacketSize: 'XXXXL' }],
    ['jaket kosong', { jacketSize: '' }],
    ['video: berkas Drive', { videoUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view' }],
    ['video: folder Drive', { videoUrl: 'https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrSt?usp=sharing' }],
    ['video: folder Drive per akun', { videoUrl: 'https://drive.google.com/drive/u/1/folders/1AbCdEfGhIjKlMnOpQrSt' }],
    ['video: open?id=', { videoUrl: 'https://drive.google.com/open?id=1AbCdEfGhIjKlMnOpQrSt' }],
    ['video: uc?export=download&id=', { videoUrl: 'https://drive.google.com/uc?export=download&id=1AbCdEfGhIjKlMnOpQrSt' }],
    ['video: spasi di tepi dipangkas', { videoUrl: '  https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view  ' }],
    ['video: TikTok', { videoUrl: 'https://www.tiktok.com/@nfl.ugm/video/7300000000000000000' }],
    ['video: http biasa', { videoUrl: 'http://example.com/video.mp4' }],
    ['video: bukan URL', { videoUrl: 'bukan tautan' }],
    ['video: skema ftp', { videoUrl: 'ftp://example.com/v.mp4' }],
    ['video: tanpa host', { videoUrl: 'https://' }],
    ['video: kosong', { videoUrl: '' }],
    ['video: spasi saja', { videoUrl: '   ' }],
    ['video: bukan string', { videoUrl: 42 }],
    ['video: YouTube', { videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' }],
    ['video: ada spasi di tengah', { videoUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view dan teks' }],
    ['video: 301 karakter', { videoUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?x=' + 'a'.repeat(300 - 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?x='.length + 1) }],
    ['video: 300 karakter', { videoUrl: 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?x=' + 'a'.repeat(300 - 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrSt/view?x='.length) }],
    ['tanpa persetujuan', { consent: false }],
    ['persetujuan string', { consent: 'true' }],
    ['banyak salah sekaligus', { fullName: '', email: 'x', whatsapp: '1', folderUrl: '', videoUrl: 'bukan tautan', consent: false }],
    ['tipe salah', { fullName: 123, email: null, videoUrl: {} }],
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
