import { cookies } from 'next/headers';
import { sessionCookieName } from '@/lib/auth/session';
import { isSameOrigin } from '@/lib/rate-limit';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: 'Permintaan ditolak' }, { status: 403 });
  const jar = await cookies();
  jar.set(sessionCookieName(), '', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0 });
  return Response.json({ ok: true });
}
