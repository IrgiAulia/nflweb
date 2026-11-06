import 'server-only';
import { JWT } from 'google-auth-library';
import { google } from '@/lib/env';

let client: JWT | null = null;

/** Service account untuk Sheets (baca/tulis), Docs (baca/tambah catatan), dan Drive (baca berkas). */
export function googleAuth(): JWT {
  if (client) return client;
  const cfg = google();
  client = new JWT({
    email: cfg.clientEmail,
    key: cfg.privateKey,
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/documents',
      'https://www.googleapis.com/auth/drive.readonly',
    ],
  });
  return client;
}
