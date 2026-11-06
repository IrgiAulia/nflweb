import 'server-only';
import { docs as docsApi } from '@googleapis/docs';
import { drive as driveApi } from '@googleapis/drive';
import { googleAuth } from '@/lib/google/auth';

/** Penanda bagian di dokumen esai. HARUS sama dengan konstanta di apps-script/Code.gs. */
export const DOC_MARKERS = { essay: 'ESAI MOTIVASI', notes: 'CATATAN REVIEWER' } as const;

/** Ambil ID Google (Docs/Drive/Sheets) dari URL. */
export function googleIdFromUrl(url: string): string | null {
  const m = url.match(/\/d\/([A-Za-z0-9_-]{15,})/) || url.match(/[?&]id=([A-Za-z0-9_-]{15,})/) || url.match(/folders\/([A-Za-z0-9_-]{15,})/);
  return m ? m[1] : null;
}

type StructuralElement = {
  paragraph?: { elements?: { textRun?: { content?: string | null } | null }[] | null } | null;
};

/** Ekstrak isi esai (antara penanda ESAI MOTIVASI dan CATATAN REVIEWER) dari struktur dokumen. */
export function extractEssay(content: StructuralElement[]): string {
  const paragraphs = content
    .filter((el) => el.paragraph)
    .map((el) => (el.paragraph?.elements ?? []).map((e) => e.textRun?.content ?? '').join('').replace(/\n$/, ''));
  const start = paragraphs.findIndex((p) => p.trim() === DOC_MARKERS.essay);
  if (start < 0) return paragraphs.join('\n').trim();
  let end = paragraphs.findIndex((p, i) => i > start && p.trim() === DOC_MARKERS.notes);
  if (end < 0) end = paragraphs.length;
  return paragraphs.slice(start + 1, end).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export async function readEssay(docUrl: string): Promise<string> {
  const documentId = googleIdFromUrl(docUrl);
  if (!documentId) return '';
  const api = docsApi({ version: 'v1', auth: googleAuth() as never });
  const res = await api.documents.get({ documentId });
  return extractEssay((res.data.body?.content ?? []) as StructuralElement[]);
}

/** Tambahkan catatan reviewer di akhir dokumen (setelah penanda CATATAN REVIEWER). */
export async function appendReviewerNote(docUrl: string, entry: string): Promise<void> {
  const documentId = googleIdFromUrl(docUrl);
  if (!documentId) return;
  const api = docsApi({ version: 'v1', auth: googleAuth() as never });
  await api.documents.batchUpdate({
    documentId,
    requestBody: { requests: [{ insertText: { text: `\n${entry}\n`, endOfSegmentLocation: { segmentId: '' } } }] },
  });
}

export async function streamDriveFile(fileUrl: string) {
  const fileId = googleIdFromUrl(fileUrl);
  if (!fileId) return null;
  const api = driveApi({ version: 'v3', auth: googleAuth() as never });
  const meta = await api.files.get({ fileId, fields: 'name,mimeType,size', supportsAllDrives: true });
  const media = await api.files.get({ fileId, alt: 'media', supportsAllDrives: true }, { responseType: 'stream' });
  return {
    stream: media.data as unknown as NodeJS.ReadableStream,
    name: meta.data.name || 'berkas',
    mime: meta.data.mimeType || 'application/octet-stream',
    size: meta.data.size ? Number(meta.data.size) : undefined,
  };
}
