# Website Nusantara Future Leaders 2026

Website resmi NFL 2026 berbasis **Next.js 16 (App Router) + TypeScript**. Pendaftaran dilakukan langsung di website dan tersimpan **realtime** ke Google Spreadsheet; panitia mereview berkas lewat **portal privat** `/panitia`.

- Rencana produk lengkap: [`docs/PRD.md`](docs/PRD.md)
- Setup Google (Sheets, Docs, Drive, Apps Script): [`docs/SETUP-GOOGLE.md`](docs/SETUP-GOOGLE.md)

## Halaman

| Rute | Isi |
|---|---|
| `/` | Beranda: hero, Apa itu NFL, Isu, Featured Program, Cerita Perjalanan, testimoni, CTA |
| `/nfl-2026` | Program: kegiatan, benefit, rangkaian acara, tahapan seleksi, persyaratan, **form pendaftaran**, FAQ |
| `/verifikasi` | Konfirmasi email pendaftar (dari tautan email) |
| `/panitia` | Portal panitia (masuk dengan token universal): antrean pendaftar, detail, penilaian — privat, `noindex` |

## Menjalankan

Butuh Node.js ≥ 20.9.

```bash
npm install
cp .env.example .env.local     # isi AUTH_SECRET dan PANITIA_TOKEN (lihat di bawah)
npm run dev                    # http://localhost:3000
```

Tanpa kredensial Google, website berjalan dengan `STORAGE_DRIVER=local` (bawaan): data di `.data/` (tidak ikut git), email verifikasi **tidak dikirim** melainkan ditulis ke `.data/outbox/*.json` (berisi tautan verifikasi) agar alur bisa dicoba penuh di laptop.

### Akses portal panitia

Tidak ada akun per orang: seluruh panitia memasukkan **satu token universal** di `/panitia` (opsional mengisi nama untuk kolom *Direview Oleh*).

```bash
npm run generate-token        # cetak token acak 32 karakter
```

Isi di `.env.local` (dan di environment Hostinger untuk produksi):

```
AUTH_SECRET=<npm run generate-token>
PANITIA_TOKEN=<npm run generate-token>     # minimal 20 karakter; kosong = portal tertutup
```

Semua panitia punya hak yang sama (skor, catatan, semua status, email hasil). Mengganti `PANITIA_TOKEN` dan restart langsung mengeluarkan semua sesi.

### Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build && npm start` | Build dan jalankan produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (strict) |
| `npm test` | Uji unit (Vitest) |

## Mengubah konten

Semua teks, tanggal, tautan, galeri, testimoni, FAQ, dan mitra ada di **satu berkas**: [`src/content/site.ts`](src/content/site.ts). Tanggal yang belum ditetapkan tertulis "Akan diumumkan". Status pendaftaran diatur lewat env `REGISTRATION_OPEN` dan `REGISTRATION_DEADLINE` tanpa mengubah kode.

## Desain dan animasi

- Desain asli dipertahankan: [`src/app/globals.css`](src/app/globals.css) adalah `style.css` lama dengan nama kelas dan markup yang sama. Tambahan baru ada di [`src/app/extras.css`](src/app/extras.css); portal panitia memakai `src/app/panitia/panitia.css`.
- Animasi scroll dan kartu (smooth scroll, judul muncul per kata, parallax hero, kartu terbuka dengan clip-path, kartu bertumpuk, sorotan/tilt kursor, hitung naik) diimplementasikan sendiri di [`src/components/motion/MotionRoot.tsx`](src/components/motion/MotionRoot.tsx) dengan satu pustaka: `lenis`. Semuanya mati pada `prefers-reduced-motion`, dan konten tetap tampil tanpa JavaScript.

## Struktur kode

```text
src/
├── app/
│   ├── (site)/            Halaman publik: /, /nfl-2026, /verifikasi
│   ├── panitia/           Portal privat (login, antrean, detail)
│   ├── api/               register · verify · panitia/*
│   ├── globals.css        CSS asli situs lama
│   └── extras.css         CSS tambahan (animasi, form, program)
├── components/            home · program · register · panitia · motion
├── content/site.ts        Seluruh konten yang bisa diedit
├── lib/
│   ├── store/             Kontrak RegistrationStore: local.ts, google.ts
│   ├── google/            Sheets/Docs/Drive client, kontrak kolom, Apps Script client
│   ├── auth/              Token universal, sesi JWT, guard API
│   └── registration/      Skema zod, aturan berkas, tipe
├── proxy.ts               Gerbang /panitia dan /api/panitia (Next 16)
apps-script/               Code.gs + appsscript.json (ditempel ke Spreadsheet)
docs/                      PRD dan panduan setup
tests/                     Uji unit
```

## Keamanan (ringkas)

Validasi server (zod) dan pengecekan tipe berkas via magic bytes, honeypot + waktu isi minimum + rate limit, token verifikasi HMAC 48 jam dengan konfirmasi lewat tombol (bukan sekadar membuka tautan), portal panitia dengan token universal (perbandingan waktu-konstan, dibatasi per IP, tertutup bila belum dikonfigurasi) dan sesi JWT di cookie `HttpOnly`/`Secure`/`SameSite=Lax`, cek same-origin pada semua mutasi, berkas peserta hanya lewat proxy ber-autentikasi (tidak pernah publik), header keamanan dan CSP. Detail di PRD bagian 9.

## Hosting

Dihosting di **Hostinger Node.js** (website memakai API route dan runtime Node, jadi tidak dapat di GitHub Pages seperti versi statis sebelumnya). Langkah deploy, variabel environment, dan checklist uji: [`docs/SETUP-GOOGLE.md`](docs/SETUP-GOOGLE.md) bagian 6–7. `public/CNAME` dipertahankan hanya sebagai arsip domain lama.

## Catatan

- Font judul dimuat dari Google Fonts; foto testimoni placeholder dari Unsplash (perlu internet). Ganti dengan foto asli di `src/content/site.ts`.
- `gambar-4.jpeg` dirujuk skrip lama tetapi tidak ada di repo, jadi galeri memakai 4 foto yang tersedia.
- Testimoni dan sebagian FAQ masih contoh awal dan perlu diperbarui panitia.
