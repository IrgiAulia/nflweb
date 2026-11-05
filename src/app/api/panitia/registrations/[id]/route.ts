import { z } from 'zod';
import { guardApi } from '@/lib/auth/guard';
import { ConflictError, REVIEWER_STATUSES, STATUSES, type ReviewPatch } from '@/lib/registration/types';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ID_RE = /^NFL26-[A-Z2-9]{6}$/;
const score = z.number().int().min(1).max(5).nullable();

const patchSchema = z
  .object({
    scoreEssay: score.optional(),
    scoreLeadership: score.optional(),
    scoreContribution: score.optional(),
    status: z.enum(STATUSES).optional(),
    notes: z.string().max(4000).optional(),
    expectedUpdatedAt: z.string().max(40).optional(),
  })
  .strict();

type Ctx = { params: Promise<{ id: string }> };

export async function GET(req: Request, { params }: Ctx) {
  const guard = await guardApi(req);
  if (!guard.ok) return guard.response;
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: 'ID tidak valid' }, { status: 400 });

  const store = getStore();
  const registration = await store.get(id).catch(() => null);
  if (!registration) return Response.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });

  // Esai hanya diambil saat diminta (polling ringan tidak perlu memanggil Docs API).
  const withEssay = new URL(req.url).searchParams.get('essay') !== '0';
  let essay: string | null = null;
  let essayError = false;
  if (withEssay) {
    try {
      essay = await store.getEssay(id);
    } catch (err) {
      essayError = true;
      console.error('[panitia] gagal membaca esai:', err instanceof Error ? err.message : err);
    }
  }
  return Response.json({ registration, essay, essayError }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PATCH(req: Request, { params }: Ctx) {
  const guard = await guardApi(req, { mutating: true });
  if (!guard.ok) return guard.response;
  const { session } = guard;
  const { id } = await params;
  if (!ID_RE.test(id)) return Response.json({ error: 'ID tidak valid' }, { status: 400 });

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Data penilaian tidak valid' }, { status: 400 });
  const { expectedUpdatedAt, ...patch } = parsed.data;

  const store = getStore();
  const current = await store.get(id).catch(() => null);
  if (!current) return Response.json({ error: 'Pendaftar tidak ditemukan' }, { status: 404 });

  if (session.role !== 'admin') {
    if (!current.emailVerified) return Response.json({ error: 'Email pendaftar belum terverifikasi.' }, { status: 409 });
    if (patch.status && !REVIEWER_STATUSES.includes(patch.status)) {
      return Response.json({ error: 'Keputusan akhir hanya dapat ditetapkan admin.' }, { status: 403 });
    }
    if (!REVIEWER_STATUSES.includes(current.status)) {
      return Response.json({ error: 'Pendaftar ini sudah diputuskan; hanya admin yang dapat mengubahnya.' }, { status: 403 });
    }
  }

  // Pertama kali dinilai → otomatis "Sedang Direview" bila status masih menunggu.
  // (Klien selalu mengirim status saat ini, jadi "tidak diubah" = sama dengan status sekarang.)
  const scoreOrNoteChanged =
    (patch.scoreEssay !== undefined && patch.scoreEssay !== current.scoreEssay) ||
    (patch.scoreLeadership !== undefined && patch.scoreLeadership !== current.scoreLeadership) ||
    (patch.scoreContribution !== undefined && patch.scoreContribution !== current.scoreContribution) ||
    (patch.notes !== undefined && patch.notes !== current.notes);
  const statusUntouched = patch.status === undefined || patch.status === current.status;
  const finalPatch: ReviewPatch = { ...patch };
  if (statusUntouched && scoreOrNoteChanged && current.status === 'Menunggu Review') finalPatch.status = 'Sedang Direview';

  try {
    const updated = await store.review(id, finalPatch, { name: session.name, email: session.email }, expectedUpdatedAt);
    return Response.json({ registration: updated });
  } catch (err) {
    if (err instanceof ConflictError) {
      return Response.json({ error: 'Data ini baru saja diubah oleh pengguna lain.', conflict: true, registration: err.latest }, { status: 409 });
    }
    console.error('[panitia] gagal menyimpan penilaian:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Penilaian belum tersimpan. Coba lagi.' }, { status: 502 });
  }
}
