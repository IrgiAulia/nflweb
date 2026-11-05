import { z } from 'zod';
import { PROVINCES } from '@/lib/regions';

export const ESSAY_MIN_WORDS = 450;
export const ESSAY_MAX_WORDS = 800;
export const GRADES = ['X', 'XI', 'XII'] as const;
export const POSITIONS = ['Ketua', 'Wakil Ketua', 'Pengurus Inti Lainnya'] as const;

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

/** 0812… / +62812… / 62812… → 62812… */
export function normalizeWhatsapp(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  return digits;
}

export function normalizeInstagram(raw: string): string {
  const handle = raw.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/[/?].*$/, '').replace(/^@/, '');
  return handle ? '@' + handle : '';
}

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
  instagram: z
    .string({ error: 'Akun Instagram wajib diisi' })
    .trim()
    .transform(normalizeInstagram)
    .refine((v) => /^@[A-Za-z0-9._]{1,30}$/.test(v), 'Akun Instagram tidak valid, mis. @nfl.ugm'),
  schoolName: text('Nama sekolah', 3, 120),
  city: text('Kota/kabupaten', 2, 80),
  province: z.enum(PROVINCES as [string, ...string[]], { error: 'Pilih provinsi' }),
  grade: z.enum(GRADES, { error: 'Pilih kelas' }),
  orgName: text('Nama organisasi', 2, 100),
  orgPosition: z.enum(POSITIONS, { error: 'Pilih jabatan' }),
  orgTerm: text('Masa jabatan', 4, 30),
  essay: z
    .string({ error: 'Esai wajib diisi' })
    .trim()
    .refine((v) => countWords(v) >= ESSAY_MIN_WORDS, `Esai minimal ${ESSAY_MIN_WORDS} kata`)
    .refine((v) => countWords(v) <= ESSAY_MAX_WORDS, `Esai maksimal ${ESSAY_MAX_WORDS} kata`)
    .refine((v) => v.length <= 9000, 'Esai terlalu panjang'),
  consent: z.literal(true, { error: 'Anda perlu menyetujui pernyataan ini' }),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type FieldErrors = Partial<Record<keyof RegistrationInput | 'cv' | 'twibbon' | 'form', string>>;
