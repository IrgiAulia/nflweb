import { APPS_SCRIPT_URL } from '@/lib/client/config';

/**
 * Content-Security-Policy untuk situs statis (dipasang lewat <meta>).
 * - script-src 'unsafe-inline': Next mengeluarkan skrip inline untuk hidrasi; tidak ada HTML buatan pengguna yang dirender
 *   (React meng-escape semua teks), jadi risikonya dibatasi. Hash/nonce tidak praktis pada hosting statis.
 * - connect-src hanya ke situs sendiri, Apps Script (+ domain hasil redirect-nya), dan reCAPTCHA.
 * - blob: untuk pratinjau CV/twibbon di portal panitia.
 */
function appsScriptOrigins(): string[] {
  const out = ['https://script.google.com', 'https://script.googleusercontent.com'];
  try {
    if (APPS_SCRIPT_URL) {
      const u = new URL(APPS_SCRIPT_URL);
      // Workspace dapat memakai /a/macros/<domain>/…; origin tetap script.google.com. URL lokal (uji) ikut diizinkan.
      if (!out.includes(u.origin)) out.push(u.origin);
    }
  } catch {
    /* URL tidak valid: biarkan daftar bawaan */
  }
  return out;
}

export const CSP: string =
  process.env.NODE_ENV === 'production'
    ? [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https://images.unsplash.com https://www.gstatic.com",
        `connect-src 'self' ${appsScriptOrigins().join(' ')} https://www.google.com`,
        "frame-src 'self' blob: https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
        "object-src 'self' blob:",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; ')
    : '';
