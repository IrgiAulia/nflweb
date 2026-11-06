import { SignJWT, jwtVerify } from 'jose';

/** Sesi portal panitia. Tidak ada akun per orang: `name` hanyalah label opsional untuk catatan "Direview Oleh". */
export interface Session {
  name: string;
}

export const SESSION_TTL_SECONDS = 8 * 3600;
export const sessionCookieName = () => (process.env.NODE_ENV === 'production' ? '__Host-nfl_session' : 'nfl_session');

/**
 * Kunci penandatangan = AUTH_SECRET + PANITIA_TOKEN. Mengganti token otomatis membuat semua sesi lama tidak valid.
 * Tanpa PANITIA_TOKEN (≥ 20 karakter) tidak ada kunci → semua sesi ditolak.
 */
function key(): Uint8Array | null {
  const token = process.env.PANITIA_TOKEN?.trim();
  if (!token || token.length < 20) return null;
  let secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') return null;
    secret = 'dev-only-secret-do-not-use-in-production';
  }
  return new TextEncoder().encode(`${secret}|${token}`);
}

export async function createSessionToken(s: Session): Promise<string> {
  const k = key();
  if (!k) throw new Error('PANITIA_TOKEN/AUTH_SECRET belum diatur');
  return new SignJWT({ name: s.name }).setProtectedHeader({ alg: 'HS256' }).setSubject('panitia').setIssuedAt().setExpirationTime(`${SESSION_TTL_SECONDS}s`).sign(k);
}

export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  const k = key();
  if (!token || !k) return null;
  try {
    const { payload } = await jwtVerify(token, k, { algorithms: ['HS256'] });
    if (payload.sub !== 'panitia') return null;
    return { name: String(payload.name ?? 'Panitia').slice(0, 60) };
  } catch {
    return null;
  }
}
