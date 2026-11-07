import { APPS_SCRIPT_URL } from '@/lib/client/config';
import { fileKey, getFileCached, getList, getRegistrationEntry, setFileCached, setList, setRegistrationEntry, shareFileRequest } from '@/lib/client/portal-cache';
import type { FileKind } from '@/lib/registration/files';
import type { Registration, ReviewPatch } from '@/lib/registration/types';

/** Kegagalan terstruktur dari Apps Script (atau jaringan). `code` stabil dipakai UI; `message` sudah berbahasa Indonesia. */
export class ApiFailure extends Error {
  constructor(
    public code: string,
    message: string,
    public extra: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiFailure';
  }
  get fieldErrors(): Record<string, string> {
    const fe = this.extra.fieldErrors;
    return fe && typeof fe === 'object' ? (fe as Record<string, string>) : {};
  }
}

export interface ApiOptions {
  session?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
}

/**
 * Satu-satunya pintu ke backend. POST `text/plain` (permintaan "sederhana" → tanpa preflight CORS, yang tidak
 * didukung Apps Script) berisi JSON {action, payload, session}. Apps Script selalu menjawab HTTP 200 dengan
 * {ok:true,data} atau {ok:false,code,error,…}; redirect 302 ke script.googleusercontent.com diikuti otomatis.
 */
export async function api<T>(action: string, payload: Record<string, unknown> = {}, opts: ApiOptions = {}): Promise<T> {
  if (!APPS_SCRIPT_URL) throw new ApiFailure('unconfigured', 'Alamat server belum diatur. Hubungi pengelola website.');

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(new DOMException('timeout', 'TimeoutError')), opts.timeoutMs ?? 30_000);
  const onAbort = () => ctrl.abort(opts.signal?.reason);
  opts.signal?.addEventListener('abort', onAbort);

  let text: string;
  try {
    const res = await fetch(APPS_SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload, session: opts.session }),
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store',
      signal: ctrl.signal,
    });
    text = await res.text();
  } catch (err) {
    if (opts.signal?.aborted) throw new ApiFailure('aborted', 'Dibatalkan.');
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new ApiFailure('timeout', 'Server terlalu lama menjawab. Coba lagi sebentar lagi.');
    }
    throw new ApiFailure('network', 'Koneksi terputus. Periksa internet Anda lalu coba lagi.');
  } finally {
    window.clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onAbort);
  }

  let body: { ok?: boolean; data?: T; code?: string; error?: string } & Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    // Mis. halaman galat HTML dari Google (kuota harian habis, deployment salah/tidak aktif).
    throw new ApiFailure('bad_response', 'Server memberi jawaban yang tidak dikenali. Coba lagi beberapa saat lagi.');
  }
  if (body && body.ok === true) return body.data as T;
  const { ok: _ok, code, error, ...rest } = body ?? {};
  void _ok;
  throw new ApiFailure(typeof code === 'string' ? code : 'server', typeof error === 'string' ? error : 'Terjadi kesalahan di server.', rest);
}

export const isUnauthorized = (err: unknown) => err instanceof ApiFailure && err.code === 'unauthorized';

// ───────────── Tipe jawaban ─────────────
export interface ConfigData {
  open: boolean;
  deadline: string;
  whatsappGroupUrl: string;
}
export interface RegisterResult {
  id: string;
  email: string;
  whatsappGroupUrl: string;
  emailSent: boolean;
}
export interface LoginResult {
  session: string;
  name: string;
  expiresAt: number;
}
export type LiveResult<T> = { rev: string; changed: false } | ({ rev: string; changed: true } & T);
export interface ListData {
  registrations: Registration[];
  sheetUrl: string;
}
export interface FileData {
  mime: string;
  filename: string;
  base64: string;
}

// ───────────── Aksi publik ─────────────
export const getConfig = () => api<ConfigData>('getConfig', {}, { timeoutMs: 15_000 });
export const registerApplicant = (payload: Record<string, unknown>) => api<RegisterResult>('register', payload, { timeoutMs: 180_000 });
export const verifyEmail = (token: string) => api<{ status: 'verified' | 'already'; name: string }>('verifyEmail', { token });
export const resendVerification = (email: string) => api<{ ok: true; message: string }>('resendVerification', { email });
export const panitiaLogin = (token: string, name: string) => api<LoginResult>('panitiaLogin', { token, name });

// ───────────── Aksi panitia (butuh sesi) ─────────────
/**
 * Daftar pendaftar. Pada pemanggilan pertama sebuah halaman (`rev` null) revisi dari cache dikirim; bila server menjawab
 * "tidak berubah" daftar tersimpan dikembalikan sebagai hasil `changed`, sehingga berpindah antar halaman portal tidak
 * membaca ulang seluruh Spreadsheet maupun mengunduh ulang daftar (lihat portal-cache.ts).
 */
export async function pollRegistrations(session: string, rev: string | null, signal?: AbortSignal): Promise<LiveResult<ListData>> {
  const cached = getList();
  const sendRev = rev ?? cached?.rev ?? null;
  const res = await api<LiveResult<ListData>>('poll', { rev: sendRev ?? undefined }, { session, signal });
  if (res.changed) {
    setList({ rev: res.rev, registrations: res.registrations, sheetUrl: res.sheetUrl });
    return res;
  }
  if (rev === null && cached && cached.rev === res.rev) return { rev: res.rev, changed: true, registrations: cached.registrations, sheetUrl: cached.sheetUrl };
  return res;
}

/** Detail satu pendaftar; memakai data dari cache (hasil sebelumnya atau baris daftar) selama revisi di server sama. */
export async function pollRegistration(session: string, id: string, rev: string | null, signal?: AbortSignal): Promise<LiveResult<{ registration: Registration }>> {
  const cached = getRegistrationEntry(id);
  const sendRev = rev ?? cached?.rev ?? null;
  const res = await api<LiveResult<{ registration: Registration }>>('get', { id, rev: sendRev ?? undefined }, { session, signal });
  if (res.changed) {
    setRegistrationEntry(id, res.rev, res.registration);
    return res;
  }
  if (rev === null && cached && cached.rev === res.rev) return { rev: res.rev, changed: true, registration: cached.registration };
  return res;
}
export const reviewRegistration = (session: string, id: string, patch: ReviewPatch, expectedUpdatedAt: string) =>
  api<{ registration: Registration }>('review', { id, patch, expectedUpdatedAt }, { session });
/** Berkas pendaftar tak pernah berubah setelah diunggah, jadi hasilnya disimpan di memori (dan permintaan kembar digabung). */
export function getFile(session: string, id: string, kind: FileKind): Promise<FileData> {
  const key = fileKey(id, kind);
  const hit = getFileCached(key);
  if (hit) return Promise.resolve(hit);
  return shareFileRequest(key, async () => {
    const file = await api<FileData>('getFile', { id, kind }, { session, timeoutMs: 60_000 });
    setFileCached(key, file);
    return file;
  });
}
export const resendToRegistrant = (session: string, id: string) => api<{ sent: true }>('resendToRegistrant', { id }, { session, timeoutMs: 60_000 });
export const sendDecision = (session: string, id: string, force: boolean) => api<{ sent: true }>('sendDecision', { id, force }, { session, timeoutMs: 60_000 });
