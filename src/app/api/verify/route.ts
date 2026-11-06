import { z } from 'zod';
import { clientIp, isSameOrigin, rateLimit } from '@/lib/rate-limit';
import { getStore } from '@/lib/store';
import { checkVerifyToken } from '@/lib/tokens';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: 'Permintaan ditolak' }, { status: 403 });
  if (!rateLimit(`verify:${clientIp(req)}`, 20, 10 * 60_000).ok) return Response.json({ error: 'Terlalu banyak percobaan' }, { status: 429 });

  const body = z.object({ token: z.string().min(10).max(600) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ status: 'invalid' }, { status: 400 });

  const check = checkVerifyToken(body.data.token);
  if (!check.ok) return Response.json({ status: check.reason }, { status: check.reason === 'expired' ? 410 : 400 });

  try {
    const result = await getStore().markVerified(check.rid);
    if (!result) return Response.json({ status: 'invalid' }, { status: 404 });
    return Response.json({ status: result.alreadyVerified ? 'already' : 'verified', name: result.registration.fullName.split(' ')[0] });
  } catch (err) {
    console.error('[verify] gagal:', err instanceof Error ? err.message : err);
    return Response.json({ status: 'error' }, { status: 502 });
  }
}
