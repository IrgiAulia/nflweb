import type { FileKind } from '@/lib/registration/files';
import type { Registration } from '@/lib/registration/types';

/**
 * Cache di memori untuk portal panitia (hilang saat halaman dimuat ulang, dikosongkan saat masuk/keluar).
 * Tujuannya menghemat panggilan ke Apps Script — bagian paling lambat portal — tanpa menyimpan data pendaftar
 * di penyimpanan permanen browser.
 *
 * - Daftar & detail pendaftar: disimpan bersama penanda revisi (`rev`) dari server. Saat dibuka lagi, `rev` lama
 *   dikirim; bila server menjawab "tidak berubah", data tersimpan dipakai (tanpa membaca ulang seluruh Spreadsheet
 *   dan tanpa mengunduh ulang daftar).
 * - Berkas (PDF/gambar base64): tidak pernah berubah setelah diunggah → disimpan dengan batas total ukuran (LRU).
 */
export interface ListSnapshot {
  rev: string;
  registrations: Registration[];
  sheetUrl: string;
}

/** Batas total karakter base64 berkas yang disimpan (~40 MB teks ≈ 30 MB berkas). */
const FILE_BUDGET_CHARS = 40_000_000;

export interface CachedFile {
  mime: string;
  filename: string;
  base64: string;
}

let list: ListSnapshot | null = null;
const registrations = new Map<string, { rev: string; registration: Registration }>();
const files = new Map<string, CachedFile>(); // urutan Map = urutan pakai (LRU: yang tertua di depan)
const fileRequests = new Map<string, Promise<CachedFile>>();
let fileChars = 0;

export const fileKey = (id: string, kind: FileKind) => `${id}:${kind}`;

export function getList(): ListSnapshot | null {
  return list;
}
export function setList(next: ListSnapshot): void {
  list = next;
}

/** Entri detail terbaru yang diketahui: hasil `get` sebelumnya, atau baris dari daftar bila revisinya sama. */
export function getRegistrationEntry(id: string): { rev: string; registration: Registration } | null {
  const own = registrations.get(id);
  if (own) return own;
  const fromList = list?.registrations.find((r) => r.id === id);
  return fromList && list ? { rev: list.rev, registration: fromList } : null;
}
export function setRegistrationEntry(id: string, rev: string, registration: Registration): void {
  registrations.set(id, { rev, registration });
}

export function getFileCached(key: string): CachedFile | null {
  const hit = files.get(key);
  if (!hit) return null;
  files.delete(key); // segarkan urutan LRU
  files.set(key, hit);
  return hit;
}
export function setFileCached(key: string, file: CachedFile): void {
  if (file.base64.length > FILE_BUDGET_CHARS) return;
  const old = files.get(key);
  if (old) fileChars -= old.base64.length;
  files.delete(key);
  files.set(key, file);
  fileChars += file.base64.length;
  for (const [k, v] of files) {
    if (fileChars <= FILE_BUDGET_CHARS) break;
    if (k === key) continue;
    files.delete(k);
    fileChars -= v.base64.length;
  }
}

/** Permintaan berkas yang sedang berjalan dipakai bersama (mis. dua tab/komponen meminta berkas yang sama). */
export function shareFileRequest(key: string, start: () => Promise<CachedFile>): Promise<CachedFile> {
  const running = fileRequests.get(key);
  if (running) return running;
  const p = start().finally(() => fileRequests.delete(key));
  fileRequests.set(key, p);
  return p;
}

export function clearPortalCache(): void {
  list = null;
  registrations.clear();
  files.clear();
  fileRequests.clear();
  fileChars = 0;
}
