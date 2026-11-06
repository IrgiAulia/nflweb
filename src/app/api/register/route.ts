import { isRegistrationOpen, registration } from '@/lib/env';
import { FILE_RULES, sniffMime, type FileKind } from '@/lib/registration/files';
import { registrationSchema, type FieldErrors } from '@/lib/registration/schema';
import { DuplicateEmailError, type UploadedFile } from '@/lib/registration/types';
import { clientIp, isSameOrigin, rateLimit } from '@/lib/rate-limit';
import { sendVerificationEmail } from '@/lib/mailer';
import { getStore } from '@/lib/store';
import { z } from 'zod';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MIN_FILL_MS = 10_000;

function fail(status: number, error: string, fieldErrors: FieldErrors = {}) {
  return Response.json({ error, fieldErrors }, { status });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return fail(403, 'Permintaan ditolak');
  if (!isRegistrationOpen()) return fail(403, 'Pendaftaran NFL 2026 sedang ditutup.');

  const ip = clientIp(req);
  const limited = rateLimit(`register:${ip}`, 15, 10 * 60_000);
  if (!limited.ok) return fail(429, `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(limited.retryAfter / 60)} menit.`);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, 'Data formulir tidak terbaca. Pastikan ukuran berkas tidak melebihi batas.');
  }

  // Honeypot: bot mengisi kolom tersembunyi → pura-pura sukses agar tidak memicu percobaan ulang.
  if (String(form.get('website') ?? '').trim() !== '') {
    return Response.json({ id: 'NFL26-XXXXXX', email: '', whatsappGroupUrl: '', emailSent: false }, { status: 201 });
  }
  const startedAt = Number(form.get('startedAt'));
  if (!Number.isFinite(startedAt) || Date.now() - startedAt < MIN_FILL_MS) {
    return fail(400, 'Formulir terkirim terlalu cepat. Periksa kembali isian Anda lalu kirim ulang.');
  }

  const raw: Record<string, unknown> = {};
  for (const key of ['fullName', 'email', 'whatsapp', 'instagram', 'schoolName', 'city', 'province', 'grade', 'orgName', 'orgPosition', 'orgTerm', 'essay']) {
    raw[key] = form.get(key)?.toString() ?? '';
  }
  raw.consent = form.get('consent')?.toString() === 'true';

  const parsed = registrationSchema.safeParse(raw);
  const fieldErrors: FieldErrors = {};
  if (!parsed.success) {
    const flat = z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined>;
    for (const [k, v] of Object.entries(flat)) if (v?.[0]) fieldErrors[k as keyof FieldErrors] = v[0];
  }

  const { maxTotalBytes, whatsappGroupUrl } = registration();
  const files: UploadedFile[] = [];
  let total = 0;
  for (const kind of ['cv', 'twibbon'] as FileKind[]) {
    const rule = FILE_RULES[kind];
    const entry = form.get(kind);
    if (!(entry instanceof File) || entry.size === 0) {
      fieldErrors[kind] = `${rule.label} wajib diunggah`;
      continue;
    }
    if (entry.size > rule.maxBytes) {
      fieldErrors[kind] = `${rule.label} melebihi ${(rule.maxBytes / 1024 / 1024).toFixed(1)} MB`;
      continue;
    }
    const bytes = new Uint8Array(await entry.arrayBuffer());
    const mime = sniffMime(bytes);
    if (!mime || !rule.mimes.includes(mime)) {
      fieldErrors[kind] = kind === 'cv' ? 'CV harus berupa file PDF' : 'Bukti twibbon harus berupa gambar JPG, PNG, atau WebP';
      continue;
    }
    total += bytes.byteLength;
    files.push({ kind, name: entry.name.slice(0, 120), mime, bytes });
  }
  if (total > maxTotalBytes) fieldErrors.form = `Total ukuran berkas melebihi ${(maxTotalBytes / 1024 / 1024).toFixed(1)} MB`;

  if (!parsed.success || Object.keys(fieldErrors).length > 0) {
    return fail(400, 'Periksa kembali isian yang ditandai.', fieldErrors);
  }

  const store = getStore();
  let created;
  try {
    const { consent, ...applicant } = parsed.data;
    void consent;
    created = await store.create(applicant, files);
  } catch (err) {
    if (err instanceof DuplicateEmailError) return fail(409, 'Email ini sudah terdaftar.', { email: 'Email ini sudah dipakai untuk mendaftar' });
    console.error('[register] gagal menyimpan:', err instanceof Error ? err.message : err);
    return fail(502, 'Pendaftaran belum dapat disimpan. Coba lagi beberapa saat lagi.');
  }

  let emailSent = false;
  try {
    await sendVerificationEmail(created);
    emailSent = true;
    await store.setEmailStatus(created.id, `Terkirim ${new Date().toISOString()}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'tidak diketahui';
    console.error('[register] email verifikasi gagal:', message);
    await store.setEmailStatus(created.id, `Gagal: ${message}`.slice(0, 200)).catch(() => undefined);
  }

  return Response.json({ id: created.id, email: created.email, whatsappGroupUrl, emailSent }, { status: 201 });
}
