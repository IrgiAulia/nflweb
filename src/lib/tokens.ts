import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { authSecret } from '@/lib/env';

const b64u = (b: Buffer | string) => Buffer.from(b).toString('base64url');

function sign(data: string, purpose: string): string {
  return createHmac('sha256', authSecret()).update(`${purpose}.${data}`).digest('base64url');
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export interface VerifyTokenPayload {
  rid: string;
  exp: number; // epoch seconds
}

export const VERIFY_TTL_SECONDS = 48 * 3600;

export function createVerifyToken(rid: string, now = Date.now()): string {
  const payload = b64u(JSON.stringify({ rid, exp: Math.floor(now / 1000) + VERIFY_TTL_SECONDS } satisfies VerifyTokenPayload));
  return `${payload}.${sign(payload, 'verify')}`;
}

export type VerifyResult = { ok: true; rid: string } | { ok: false; reason: 'invalid' | 'expired'; rid?: string };

export function checkVerifyToken(token: string, now = Date.now()): VerifyResult {
  const [payload, sig, extra] = token.split('.');
  if (!payload || !sig || extra !== undefined) return { ok: false, reason: 'invalid' };
  if (!safeEqual(sig, sign(payload, 'verify'))) return { ok: false, reason: 'invalid' };
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as VerifyTokenPayload;
    if (typeof data.rid !== 'string' || typeof data.exp !== 'number') return { ok: false, reason: 'invalid' };
    if (data.exp * 1000 < now) return { ok: false, reason: 'expired', rid: data.rid };
    return { ok: true, rid: data.rid };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}
