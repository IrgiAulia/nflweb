import { z } from 'zod';
import { sendVerificationEmail } from '@/lib/mailer';
import { clientIp, isSameOrigin, rateLimit } from '@/lib/rate-limit';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';

const GENERIC = { ok: true, message: 'Jika email tersebut terdaftar dan belum terverifikasi, tautan verifikasi baru sudah dikirim.' };

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: 'Permintaan ditolak' }, { status: 403 });
  const body = z.object({ email: z.email() }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'Email tidak valid' }, { status: 400 });
  const email = body.data.email.toLowerCase();

  const byIp = rateLimit(`resend-ip:${clientIp(req)}`, 5, 10 * 60_000);
  const byEmail = rateLimit(`resend-email:${email}`, 1, 2 * 60_000);
  if (!byIp.ok || !byEmail.ok) return Response.json({ error: 'Terlalu sering. Tunggu beberapa menit sebelum mencoba lagi.' }, { status: 429 });

  try {
    const store = getStore();
    const reg = await store.findByEmail(email);
    if (reg && !reg.emailVerified) {
      await sendVerificationEmail(reg);
      await store.setEmailStatus(reg.id, `Terkirim ulang ${new Date().toISOString()}`);
    }
  } catch (err) {
    console.error('[resend] gagal:', err instanceof Error ? err.message : err);
  }
  // Respons selalu sama agar tidak membocorkan email mana yang terdaftar.
  return Response.json(GENERIC);
}
