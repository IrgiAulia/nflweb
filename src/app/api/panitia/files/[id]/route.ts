import { guardApi } from '@/lib/auth/guard';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ID_RE = /^NFL26-[A-Z2-9]{6}$/;
const ALLOWED = new Set(['application/pdf', 'image/png', 'image/jpeg', 'image/webp']);

/** Menayangkan CV/twibbon ke portal panitia lewat proxy ber-autentikasi (berkas tidak pernah dibuat publik). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const guard = await guardApi(req);
  if (!guard.ok) return guard.response;
  const { id } = await params;
  const kind = new URL(req.url).searchParams.get('kind');
  if (!ID_RE.test(id) || (kind !== 'cv' && kind !== 'twibbon')) return Response.json({ error: 'Permintaan tidak valid' }, { status: 400 });

  try {
    const file = await getStore().openFile(id, kind);
    if (!file) return Response.json({ error: 'Berkas tidak ditemukan' }, { status: 404 });
    const mime = ALLOWED.has(file.mime) ? file.mime : 'application/octet-stream';
    const headers = new Headers({
      'Content-Type': mime,
      'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(file.filename)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    if (file.size) headers.set('Content-Length', String(file.size));
    return new Response(file.body, { headers });
  } catch (err) {
    console.error('[panitia] gagal membuka berkas:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Berkas tidak dapat dimuat' }, { status: 502 });
  }
}
