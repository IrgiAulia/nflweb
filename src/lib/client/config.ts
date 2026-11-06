/**
 * Konfigurasi publik yang ditanam saat build (NEXT_PUBLIC_*). Tidak ada rahasia di sini:
 * semua rahasia (AUTH_SECRET, PANITIA_TOKEN, RECAPTCHA_SECRET, ID folder) hidup di Script Properties Apps Script.
 * Setiap variabel harus ditulis utuh (process.env.NEXT_PUBLIC_…) agar Next dapat menanamnya.
 */
export const APPS_SCRIPT_URL = (process.env.NEXT_PUBLIC_APPS_SCRIPT_URL ?? '').trim();
export const RECAPTCHA_SITE_KEY = (process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY ?? '').trim();
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://nflugm.com').trim().replace(/\/+$/, '');
