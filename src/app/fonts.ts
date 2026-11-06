import localFont from 'next/font/local';

/**
 * Font di-host sendiri (tanpa Google Fonts saat runtime): berkas woff2 berasal dari paket @fontsource
 * dan dibundel oleh next/font saat build → tidak ada permintaan ke pihak ketiga, CSP tetap ketat.
 */

/** Poppins — seluruh teks isi (judul bagian, paragraf, tombol, kartu, formulir). */
export const poppins = localFont({
  src: [
    { path: '../../node_modules/@fontsource/poppins/files/poppins-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../../node_modules/@fontsource/poppins/files/poppins-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../../node_modules/@fontsource/poppins/files/poppins-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: '../../node_modules/@fontsource/poppins/files/poppins-latin-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
  fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Arial', 'sans-serif'],
});

/**
 * Font judul hero: Pilar Typeface (Display) oleh Ilham Herry. Berkas woff2 dikonversi dari TTF yang
 * dipasang Irgi dan disimpan di src/app/fonts/. Hanya berisi huruf kapital, angka, dan tanda baca dasar,
 * jadi cukup untuk judul hero — jangan dipakai untuk teks panjang atau karakter beraksen.
 * Variabel CSS `--font-hero` dipakai di `.hero-title` dan `.program-title`.
 */
export const heroFont = localFont({
  src: [{ path: './fonts/PilarTypeface.woff2', weight: '400', style: 'normal' }],
  variable: '--font-hero',
  display: 'swap',
  fallback: ['Impact', 'Haettenschweiler', 'Arial Narrow Bold', 'sans-serif'],
});
