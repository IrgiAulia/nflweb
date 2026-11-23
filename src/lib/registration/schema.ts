import { z } from 'zod';
import type { FileKind } from '@/lib/registration/files';

export const GRADES = ['X', 'XI', 'XII'] as const;
export const JACKET_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] as const;

/** 0812… / +62812… / 62812… → 62812… */
export function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

/**
 * Tautan (video TikTok, folder Google Drive pemberkasan): cukup URL http(s) yang valid.
 * Aturan yang sama dipakai Code.gs; diuji tests/gas/parity.test.ts.
 */
export const VIDEO_LINK_RE = /^https?:\/\/[^\s\/$.?#][^\s]*\.[^\s]{2,}$/i;
export const VIDEO_URL_MAX = 300;

const text = (label: string, min = 2, max = 120) =>
  z
    .string({ error: `${label} wajib diisi` })
    .trim()
    .min(min, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`);

export const registrationSchema = z.object({
  fullName: text('Nama lengkap', 3, 100),
  email: z.string({ error: 'Email wajib diisi' }).trim().toLowerCase().max(160, 'Email terlalu panjang').pipe(z.email('Format email tidak valid')),
  whatsapp: z
    .string({ error: 'Nomor WhatsApp wajib diisi' })
    .trim()
    .transform(normalizeWhatsapp)
    .refine((v) => /^628\d{7,12}$/.test(v), 'Gunakan nomor WhatsApp Indonesia, mis. 0812xxxxxxx'),
  schoolName: text('Asal sekolah', 3, 120),
  grade: z.enum(GRADES, { error: 'Pilih kelas' }),
  orgName: text('Nama organisasi', 2, 100),
  orgPosition: text('Jabatan', 2, 100),
  jacketSize: z.enum([...JACKET_SIZES, ''], { error: 'Ukuran jaket tidak valid' }).default(''), // opsional, seperti di Google Form
  videoUrl: z
    .string({ error: 'Tautan video TikTok wajib diisi' })
    .trim()
    .min(1, 'Tautan video TikTok wajib diisi')
    .max(VIDEO_URL_MAX, 'Tautan terlalu panjang')
    .regex(VIDEO_LINK_RE, 'Masukkan tautan (URL) yang valid, mis. https://…'),
  folderUrl: z
    .string({ error: 'Tautan Google Drive pemberkasan wajib diisi' })
    .trim()
    .min(1, 'Tautan Google Drive pemberkasan wajib diisi')
    .max(VIDEO_URL_MAX, 'Tautan terlalu panjang')
    .regex(VIDEO_LINK_RE, 'Masukkan tautan (URL) yang valid, mis. https://drive.google.com/…'),
  consent: z.literal(true, { error: 'Anda perlu menyetujui pernyataan ini' }),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type FieldErrors = Partial<Record<keyof RegistrationInput | FileKind | 'form', string>>;
