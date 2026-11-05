import 'server-only';
import { cookies } from 'next/headers';
import { readSessionToken, sessionCookieName, type Session } from '@/lib/auth/session';
import { isSameOrigin } from '@/lib/rate-limit';

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return readSessionToken(jar.get(sessionCookieName())?.value);
}

type GuardOk = { ok: true; session: Session };
type GuardFail = { ok: false; response: Response };

/** Pagar untuk route handler panitia: sesi valid (+ origin sama bila mutasi, + peran bila diminta). */
export async function guardApi(req: Request, opts: { role?: Session['role']; mutating?: boolean } = {}): Promise<GuardOk | GuardFail> {
  const session = await getSession();
  if (!session) return { ok: false, response: Response.json({ error: 'Tidak terautentikasi' }, { status: 401 }) };
  if (opts.mutating && !isSameOrigin(req)) return { ok: false, response: Response.json({ error: 'Origin tidak diizinkan' }, { status: 403 }) };
  if (opts.role && session.role !== opts.role) return { ok: false, response: Response.json({ error: 'Akses ditolak' }, { status: 403 }) };
  return { ok: true, session };
}
