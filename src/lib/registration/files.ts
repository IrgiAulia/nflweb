/** Aturan berkas pendaftaran — dipakai klien (UX) dan server (penegakan). */
export type FileKind = 'essay' | 'cv' | 'motivation' | 'twibbon' | 'followIg' | 'followTiktok' | 'repost' | 'payment';

/** Urutan berkas di formulir dan di portal panitia (mengikuti Google Form pendaftaran). */
export const FILE_KINDS: FileKind[] = ['essay', 'cv', 'motivation', 'twibbon', 'followIg', 'followTiktok', 'repost', 'payment'];

const MB = 1024 * 1024;
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const imageRule = (label: string) => ({
  label,
  mimes: IMAGE_MIMES,
  maxBytes: 1 * MB,
  accept: 'image/jpeg,image/png,image/webp',
  typeMessage: `${label} harus berupa gambar JPG, PNG, atau WebP`,
});

export const FILE_RULES: Record<FileKind, { label: string; mimes: string[]; maxBytes: number; accept: string; typeMessage: string }> = {
  essay: { label: 'Esai', mimes: ['application/pdf'], maxBytes: 2 * MB, accept: 'application/pdf,.pdf', typeMessage: 'Esai harus berupa file PDF' },
  cv: { label: 'CV', mimes: ['application/pdf'], maxBytes: 1.5 * MB, accept: 'application/pdf,.pdf', typeMessage: 'CV harus berupa file PDF' },
  motivation: { label: 'Motivation Letter', mimes: ['application/pdf'], maxBytes: 1.5 * MB, accept: 'application/pdf,.pdf', typeMessage: 'Motivation Letter harus berupa file PDF' },
  twibbon: imageRule('Bukti twibbon'),
  followIg: imageRule('Bukti follow Instagram'),
  followTiktok: imageRule('Bukti follow TikTok'),
  repost: imageRule('Bukti repost poster'),
  payment: {
    label: 'Bukti pembayaran',
    mimes: [...IMAGE_MIMES, 'application/pdf'],
    maxBytes: 2 * MB,
    accept: 'image/jpeg,image/png,image/webp,application/pdf,.pdf',
    typeMessage: 'Bukti pembayaran harus berupa gambar JPG, PNG, WebP, atau file PDF',
  },
};

/** Gambar yang boleh dikecilkan otomatis di browser sebelum diunggah. */
export const COMPRESSIBLE_KINDS: FileKind[] = ['twibbon', 'followIg', 'followTiktok', 'repost', 'payment'];

/** Deteksi tipe sebenarnya dari byte awal — tidak mempercayai Content-Type kiriman klien. */
export function sniffMime(bytes: Uint8Array): string | null {
  const startsWith = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);
  if (startsWith([0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf';
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';
  return null;
}

export function extensionFor(mime: string): string {
  return { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[mime] ?? 'bin';
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
