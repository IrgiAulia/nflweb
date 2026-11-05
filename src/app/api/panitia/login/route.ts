import { cookies } from 'next/headers';
import { z } from 'zod';
import { authenticate } from '@/lib/auth/accounts';
import { createSessionToken, SESSION_TTL_SECONDS, sessionCookieName } from '@/lib/auth/session';
import { clientIp, isSameOrigin, rateLimit, resetRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const FAIL = { error: 'Email atau password salah' };

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: 'Permintaan ditolak' }, { status: 403 });
  const body = z.object({ email: z.string().min(3).max(160), password: z.string().min(1).max(200) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json(FAIL, { status: 400 });

  const ip = clientIp(req);
  const email = body.data.email.trim().toLowerCase();
  const ipKey = `login-ip:${ip}`;
  const emailKey = `login-email:${email}`;
  const a = rateLimit(ipKey, 20, 15 * 60_000);
  const b = rateLimit(emailKey, 6, 15 * 60_000);
  if (!a.ok || !b.ok) {
    return Response.json({ error: 'Terlalu banyak percobaan masuk. Coba lagi nanti.' }, { status: 429, headers: { 'Retry-After': String(Math.max(a.retryAfter, b.retryAfter)) } });
  }

  const user = await authenticate(email, body.data.password);
  if (!user) {
    await new Promise((r) => setTimeout(r, 400)); // memperlambat tebakan beruntun
    return Response.json(FAIL, { status: 401 });
  }

  resetRateLimit(emailKey);
  const token = await createSessionToken(user);
  const jar = await cookies();
  jar.set(sessionCookieName(), token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return Response.json({ ok: true, name: user.name, role: user.role });
}
