import { z } from 'zod';
import { guardApi } from '@/lib/auth/guard';
import { sendDecisionEmail, sendVerificationEmail, type Decision } from '@/lib/mailer';
import { FINAL_STATUSES } from '@/lib/registration/types';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';

const ID_RE = /^NFL26-[A-Z2-9]{6}$/;

/** Admin: kirim ulang email verifikasi, atau kirim email hasil seleksi (sekali per pendaftar kecuali `force`). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardApi(req, { role: 'admin', mutating: true });
  if (!guard.ok) return guard.response;
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: 'ID tidak valid' }, { status: 400 });

  const body = z.object({ type: z.enum(['verification', 'decision']), force: z.boolean().optional() }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'Permintaan tidak valid' }, { status: 400 });

  const store = getStore();
  const reg = await store.get(id).catch(() => null);
  if (!reg) return Response.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });

  try {
    if (body.data.type === 'verification') {
      if (reg.emailVerified) return Response.json({ error: 'Email sudah terverifikasi.' }, { status: 409 });
      await sendVerificationEmail(reg);
      await store.setEmailStatus(id, `Terkirim ulang ${new Date().toISOString()} oleh ${guard.session.name}`);
      return Response.json({ ok: true });
    }

    if (!FINAL_STATUSES.includes(reg.status)) return Response.json({ error: 'Tetapkan status Lolos/Cadangan/Tidak Lolos terlebih dahulu.' }, { status: 409 });
    if (reg.decisionEmailSentAt && !body.data.force) {
      return Response.json({ error: 'Email hasil sudah pernah dikirim.', sentAt: reg.decisionEmailSentAt }, { status: 409 });
    }
    await sendDecisionEmail(reg, reg.status as Decision);
    await store.markDecisionEmailSent(id);
    return Response.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'tidak diketahui';
    console.error('[panitia] gagal kirim email:', message);
    return Response.json({ error: `Email gagal dikirim: ${message}` }, { status: 502 });
  }
}
