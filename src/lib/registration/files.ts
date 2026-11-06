/** Aturan berkas pendaftaran — dipakai klien (UX) dan server (penegakan). */
export type FileKind = 'cv' | 'twibbon';

export const FILE_RULES: Record<FileKind, { label: string; mimes: string[]; maxBytes: number; accept: string }> = {
  cv: { label: 'CV', mimes: ['application/pdf'], maxBytes: 1.5 * 1024 * 1024, accept: 'application/pdf,.pdf' },
  twibbon: { label: 'Bukti twibbon', mimes: ['image/jpeg', 'image/png', 'image/webp'], maxBytes: 2 * 1024 * 1024, accept: 'image/jpeg,image/png,image/webp' },
};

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
