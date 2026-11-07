# Website Nusantara Future Leaders 2026

Website resmi NFL 2026: **Next.js 16 + TypeScript** yang di-*export* menjadi **situs statis** untuk **GitHub Pages** (`nflugm.com`), tanpa server Node.js. Pendaftaran, verifikasi email, dan portal panitia dilayani satu skrip **Google Apps Script** yang terikat ke Google Spreadsheet.

- Rencana produk: [`docs/PRD.md`](docs/PRD.md)
- Setup Google (Spreadsheet, Apps Script, reCAPTCHA): [`docs/SETUP-GOOGLE.md`](docs/SETUP-GOOGLE.md)
- Deploy, cutover, domain, HTTPS: [`docs/DEPLOY-GITHUB-PAGES.md`](docs/DEPLOY-GITHUB-PAGES.md)

## Halaman

| Rute | Isi |
|---|---|
| `/` | Beranda: hero, Apa itu NFL, Isu, Featured Program, Cerita Perjalanan, testimoni, CTA |
| `/nfl-2026/` | Program lengkap + **form pendaftaran** + FAQ (status buka/tutup dibaca dari Apps Script) |
| `/verifikasi/?token=…` | Konfirmasi email pendaftar (dari tautan email) |
| `/panitia/` | Portal panitia (token universal): ruang kurasi tiga kolom (daftar pendaftar · berkas · penilaian), pendaftar terpilih di `/panitia/?id=…` — privat, `noindex` |

## Menjalankan

Butuh Node.js ≥ 20.9 (hanya di laptop/CI untuk *build*; server produksi tidak memakai Node).

```bash
npm install
node tests/e2e/mock-apps-script.mjs &       # Apps Script palsu (menjalankan Code.gs asli di sandbox), butuh Node ≥ 22.18
cp .env.example .env.local                  # isi NEXT_PUBLIC_APPS_SCRIPT_URL=http://127.0.0.1:8787/exec
npm run dev                                 # http://localhost:3000
```

Token portal untuk mock: `panitia-token-0123456789abcdef`. Email yang "terkirim" dapat dilihat di `http://127.0.0.1:8787/__state`.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build statis → folder `out/` |
| `npm run images` | Buat ulang varian gambar WebP responsif (`public/img/`) dari `assets/images/` — jalankan setiap menambah/mengganti foto |
| `npm run lint` · `npm run typecheck` | ESLint · TypeScript (strict) |
| `npm test` | Uji unit + uji `Code.gs` asli di sandbox (`tests/gas`) |
| `npm run e2e` | Uji browser Chromium terhadap `out/` + mock Apps Script (build dengan `NEXT_PUBLIC_APPS_SCRIPT_URL=http://127.0.0.1:8787/exec NEXT_PUBLIC_RECAPTCHA_SITE_KEY=e2e-site-key`; butuh paket `playwright`) |

## Arsitektur singkat

```text
Browser ─► GitHub Pages (out/, HTTPS otomatis)
   └────► Apps Script Web App ─► Spreadsheet · Drive · MailApp · reCAPTCHA
```

Semua rahasia ada di *Script properties* Apps Script; situs statis hanya memuat nilai publik (`NEXT_PUBLIC_*`). Detail dan batasan (tanpa IP pengunjung, CSP lewat `<meta>`, dll.) ada di PRD bagian 7 dan 9.

## Mengubah konten

**Foto & logo:** simpan berkas asli beresolusi tinggi di `assets/images/` (tidak ikut diterbitkan), jalankan `npm run images`, lalu commit hasilnya (`public/img/*.webp` dan `src/lib/image-manifest.json`). Kode tetap merujuk nama asli (mis. `/gambar-1.jpeg`); pemuat gambar ([`image-loader.ts`](src/lib/image-loader.ts)) memilih varian WebP terkecil yang cukup tajam untuk layar pengunjung. Tes `tests/images.test.ts` gagal bila ada gambar sumber yang belum dibuatkan varian.

Semua teks, tanggal, tautan, galeri, testimoni, FAQ, dan mitra ada di [`src/content/site.ts`](src/content/site.ts). Buka/tutup pendaftaran dan batas akhir diatur lewat Script properties `REGISTRATION_OPEN` / `REGISTRATION_DEADLINE` — **tanpa deploy ulang**.

## Struktur kode

```text
src/
├── app/            (site)/ halaman publik · panitia/ portal · robots/sitemap · CSS
├── components/     home · program · register · panitia · motion
├── content/site.ts Seluruh konten yang bisa diedit
└── lib/
    ├── client/     api.ts (satu-satunya pintu ke Apps Script), session, reCAPTCHA, status pendaftaran
    ├── registration/  skema zod (validasi di browser), aturan berkas, tipe
    └── csp.ts      Content-Security-Policy untuk <meta>
apps-script/        Code.gs + appsscript.json (ditempel ke Spreadsheet)
tests/              unit · gas/ (Code.gs di sandbox + paritas dengan TS) · e2e/ (Playwright + mock)
.github/workflows/  ci · deploy (GitHub Pages) · cert-check (pantau sertifikat)
```

## Desain dan animasi

Gaya komponen terinspirasi dari design system skydive.com (kartu berpinggir halus, tombol pil, radius besar, bayangan lembut; tidak ada aset/logo/gambar Skydive), dengan palet dan beberapa elemen dari desain awal NFL: hijau hutan `#07543b`/`#043c2c`, emas `#e8b640`, krem `#faf6e9`, tinta hijau tua `#173a2c`. Elemen awal yang dipertahankan secukupnya: header dan footer hijau tua berlogo putih (`header-logos.png`), latar hero hijau polos (tanpa pola), garis tiga-ruas di bawah judul bagian, dan kicker huruf kapital beremas. Ilustrasi pohon/gunungan, cincin, dan motif ikat hero lama tidak dipakai.

- **Token & komponen:** [`globals.css`](src/app/globals.css) (token, tombol, header, footer), [`sections.css`](src/app/sections.css) (beranda + subhalaman program), [`forms.css`](src/app/forms.css) (formulir, dialog, verifikasi), `panitia.css` (portal, memakai token yang sama).
- **Tipografi:** Poppins untuk semua teks isi (paket `@fontsource`, lewat `next/font/local`, tanpa Google Fonts) dan **Pilar Typeface (Display)** untuk judul hero lewat `--font-hero` ([`fonts.ts`](src/app/fonts.ts), berkas di `src/app/fonts/`). Pilar hanya berisi huruf kapital, angka, dan tanda baca dasar, jadi pakai khusus untuk judul.
- **Animasi:** pustaka [Motion](https://motion.dev) (`motion/react`, dulu Framer Motion) lewat `LazyMotion` — komponen di [`src/components/motion/`](src/components/motion) (`Reveal`, `Stagger`, `CountUp`, `Parallax`, `Deck`, `MotionProvider`) plus `SplitText`, `Hero` (foto mengikuti kursor), `Gallery` (geser/drag), dan `SiteHeader`. Mati otomatis pada `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`), dan konten tetap tampil tanpa JavaScript (atribut `data-m` + kelas `js`).

## Catatan

- Font di-host sendiri (tanpa Google Fonts).
- **Performa:** gambar responsif WebP (beranda 2,2 MB → ±0,5 MB di ponsel); validator formulir (zod) dan reCAPTCHA baru dimuat saat formulir mendekati layar; halaman yang memanggil Apps Script memasang `preconnect`. Portal panitia menyimpan daftar, detail, dan berkas pendaftar di memori (bukan di penyimpanan browser) selama sesi sehingga berpindah halaman tidak membaca ulang Spreadsheet atau mengunduh ulang berkas, dan polling melonggar bertahap bila data tak berubah ([`portal-cache.ts`](src/lib/client/portal-cache.ts), [`useLive.ts`](src/components/panitia/useLive.ts)).
- Bagian testimoni dan tautan website di footer sudah dihapus atas permintaan panitia; sebagian FAQ masih contoh awal.
