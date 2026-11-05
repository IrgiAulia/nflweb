import { SignJWT, jwtVerify } from 'jose';
import type { Role } from '@/lib/registration/types';

export interface Session {
  email: string;
  name: string;
  role: Role;
}

export const SESSION_TTL_SECONDS = 8 * 3600;
export const sessionCookieName = () => (process.env.NODE_ENV === 'production' ? '__Host-nfl_session' : 'nfl_session');

function key(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET belum diatur');
  return new TextEncoder().encode('dev-only-secret-do-not-use-in-production');
}

export async function createSessionToken(s: Session): Promise<string> {
  return new SignJWT({ name: s.name, role: s.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(s.email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key());
}

export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (!payload.sub || (payload.role !== 'admin' && payload.role !== 'reviewer')) return null;
    return { email: payload.sub, name: String(payload.name ?? payload.sub), role: payload.role };
  } catch {
    return null;
  }
}
