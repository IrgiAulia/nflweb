import { preconnect } from 'react-dom';
import { APPS_SCRIPT_URL } from '@/lib/client/config';

/**
 * Membuka koneksi (DNS + TLS) ke Apps Script lebih awal pada halaman yang memanggil API saat dimuat.
 * Permintaan ke script.google.com dialihkan (302) ke script.googleusercontent.com, jadi keduanya disiapkan.
 * Tanpa alamat server (dev/uji) tidak melakukan apa pun. Komponen server: hasilnya <link rel="preconnect"> di <head>.
 */
export function ApiPreconnect() {
  if (APPS_SCRIPT_URL) {
    const origins = new Set(['https://script.google.com', 'https://script.googleusercontent.com']);
    try {
      origins.add(new URL(APPS_SCRIPT_URL).origin);
    } catch {
      /* URL tidak valid: pakai bawaan */
    }
    // crossOrigin cocok dengan fetch(credentials: 'omit') di src/lib/client/api.ts → koneksi yang disiapkan benar-benar dipakai.
    origins.forEach((origin) => preconnect(origin, { crossOrigin: 'anonymous' }));
  }
  return null;
}
