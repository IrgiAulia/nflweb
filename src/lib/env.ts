import 'server-only';

const truthy = (v: string | undefined, fallback: boolean) => (v === undefined || v.trim() === '' ? fallback : ['1', 'true', 'yes', 'on'].includes(v.trim().toLowerCase()));

export type StorageDriver = 'local' | 'google';

export function storageDriver(): StorageDriver {
  return process.env.STORAGE_DRIVER === 'google' ? 'google' : 'local';
}

export function siteUrl(): string {
  return (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

/** Rahasia penanda tangan. Di produksi wajib diisi; di pengembangan memakai nilai tetap agar mudah dicoba. */
export function authSecret(): string {
  const s = process.env.AUTH_SECRET;
  if (s && s.length >= 16) return s;
  if (isProduction()) throw new Error('AUTH_SECRET belum diatur (minimal 16 karakter)');
  return 'dev-only-secret-do-not-use-in-production';
}

export function registration() {
  const deadlineRaw = process.env.REGISTRATION_DEADLINE?.trim();
  const deadline = deadlineRaw ? new Date(deadlineRaw) : null;
  return {
    flagOpen: truthy(process.env.REGISTRATION_OPEN, true),
    deadline: deadline && !Number.isNaN(deadline.getTime()) ? deadline : null,
    whatsappGroupUrl: process.env.WHATSAPP_GROUP_URL?.trim() || '',
    maxTotalBytes: Math.max(0.5, Number(process.env.MAX_TOTAL_UPLOAD_MB || 3.5)) * 1024 * 1024,
  };
}

export function isRegistrationOpen(now = new Date()): boolean {
  const r = registration();
  if (!r.flagOpen) return false;
  if (r.deadline && now > r.deadline) return false;
  return true;
}

export function google() {
  const need = (k: string) => {
    const v = process.env[k]?.trim();
    if (!v) throw new Error(`Env ${k} wajib diisi saat STORAGE_DRIVER=google`);
    return v;
  };
  return {
    clientEmail: need('GOOGLE_SERVICE_ACCOUNT_EMAIL'),
    privateKey: need('GOOGLE_PRIVATE_KEY').replace(/\\n/g, '\n'),
    sheetId: need('GOOGLE_SHEET_ID'),
    sheetTab: process.env.GOOGLE_SHEET_TAB?.trim() || 'Pendaftar',
    driveFolderId: need('GOOGLE_DRIVE_FOLDER_ID'),
    appsScriptUrl: need('APPS_SCRIPT_URL'),
    appsScriptSecret: need('APPS_SCRIPT_SECRET'),
  };
}
