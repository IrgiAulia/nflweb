import { createHash } from 'node:crypto';
import { guardApi } from '@/lib/auth/guard';
import { storageDriver } from '@/lib/env';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Daftar pendaftar untuk antrean panitia. Dipolling klien tiap beberapa detik; mendukung ETag agar hemat bandwidth. */
export async function GET(req: Request) {
  const guard = await guardApi(req);
  if (!guard.ok) return guard.response;

  try {
    const registrations = await getStore().list();
    const payload = {
      registrations,
      driver: storageDriver(),
      sheetUrl: storageDriver() === 'google' && process.env.GOOGLE_SHEET_ID ? `https://docs.google.com/spreadsheets/d/${process.env.GOOGLE_SHEET_ID}/edit` : '',
    };
    const body = JSON.stringify(payload);
    const etag = `"${createHash('sha1').update(body).digest('base64url')}"`;
    const headers = { ETag: etag, 'Cache-Control': 'private, no-store' };
    if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });
    return new Response(body, { headers: { ...headers, 'Content-Type': 'application/json' } });
  } catch (err) {
    console.error('[panitia] gagal membaca daftar:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Tidak dapat membaca data dari penyimpanan' }, { status: 502 });
  }
}
