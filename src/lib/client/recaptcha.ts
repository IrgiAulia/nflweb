import { RECAPTCHA_SITE_KEY } from '@/lib/client/config';

interface Grecaptcha {
  ready(cb: () => void): void;
  execute(siteKey: string, opts: { action: string }): Promise<string>;
}
declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

let loading: Promise<void> | null = null;

/** Muat skrip reCAPTCHA v3 sekali saja (hanya di halaman pendaftaran). Tanpa site key (dev/uji) → tidak melakukan apa pun. */
export function loadRecaptcha(): Promise<void> {
  if (!RECAPTCHA_SITE_KEY) return Promise.resolve();
  if (window.grecaptcha) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(RECAPTCHA_SITE_KEY)}`;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      loading = null;
      reject(new Error('Skrip reCAPTCHA gagal dimuat'));
    };
    document.head.appendChild(s);
  });
  return loading;
}

/** Token sekali pakai untuk aksi tertentu; kosong bila reCAPTCHA tidak dikonfigurasi. */
export async function recaptchaToken(action: string): Promise<string> {
  if (!RECAPTCHA_SITE_KEY) return '';
  await loadRecaptcha();
  const g = window.grecaptcha;
  if (!g) throw new Error('reCAPTCHA tidak tersedia');
  await new Promise<void>((resolve) => g.ready(resolve));
  return g.execute(RECAPTCHA_SITE_KEY, { action });
}
