import 'server-only';
import { createHash, timingSafeEqual } from 'node:crypto';

/** Panjang minimum token akses panitia. Buat dengan `npm run generate-token`. */
export const MIN_TOKEN_LENGTH = 20;
export const DEFAULT_REVIEWER_NAME = 'Panitia';

/** Token universal portal panitia (env PANITIA_TOKEN). `null` = belum dikonfigurasi → portal tertutup (fail closed). */
export function panitiaToken(): string | null {
  const t = process.env.PANITIA_TOKEN?.trim();
  return t && t.length >= MIN_TOKEN_LENGTH ? t : null;
}

/** Perbandingan waktu-konstan lewat hash SHA-256 (panjang input tidak bocor). */
export function checkPanitiaToken(input: string): boolean {
  const expected = panitiaToken();
  if (!expected) return false;
  const a = createHash('sha256').update(input.trim()).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

/** Nama pengisi (opsional, hanya untuk kolom "Direview Oleh"): buang karakter kontrol, rapikan spasi, maks 60 karakter. */
export function cleanReviewerName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
  return s || DEFAULT_REVIEWER_NAME;
}
