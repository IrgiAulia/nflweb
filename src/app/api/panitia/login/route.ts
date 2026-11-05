import { cookies } from 'next/headers';
import { z } from 'zod';
import { checkPanitiaToken, cleanReviewerName, panitiaToken } from '@/lib/auth/token';
import { createSessionToken, SESSION_TTL_SECONDS, sessionCookieName } from '@/lib/auth/session';
import { clientIp, isSameOrigin, rateLimit, resetRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const FAIL = { error: 'Token tidak valid' };

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: 'Permintaan ditolak' }, { status: 403 });
  if (!panitiaToken()) {
    console.error('[auth] PANITIA_TOKEN belum diatur (minimal 20 karakter); portal panitia ditutup.');
    return Response.json({ error: 'Portal belum dikonfigurasi. Hubungi pengelola website.' }, { status: 503 });
  }
  const body = z.object({ token: z.string().min(1).max(200), name: z.string().max(200).optional() }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json(FAIL, { status: 400 });

  // Batas per IP (token acak panjang tak mungkin ditebak; pembatas ini hanya meredam percobaan otomatis).
  const ipKey = `login-ip:${clientIp(req)}`;
  const limit = rateLimit(ipKey, 10, 15 * 60_000);
  if (!limit.ok) {
    return Response.json({ error: 'Terlalu banyak percobaan. Coba lagi nanti.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } });
  }

  if (!checkPanitiaToken(body.data.token)) {
    await new Promise((r) => setTimeout(r, 400)); // memperlambat tebakan beruntun
    return Response.json(FAIL, { status: 401 });
  }

  resetRateLimit(ipKey);
  const name = cleanReviewerName(body.data.name);
  const jar = await cookies();
  jar.set(sessionCookieName(), await createSessionToken({ name }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return Response.json({ ok: true, name });
}
