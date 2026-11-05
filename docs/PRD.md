# PRD — Perbaikan Website Nusantara Future Leaders (NFL) 2026

| | |
|---|---|
| Status | Draft final, siap implementasi |
| Pemilik | Irgi (NFL 2026 · Serikat Mahasiswa UGM) |
| Repo | `nflugm/website` |
| Terakhir diperbarui | 5 November 2026 |

## 1. Ringkasan

Website NFL saat ini adalah satu halaman statis (HTML/CSS/JS) dengan tombol **Daftar** yang mengarah ke Google Forms. Dokumen ini mendefinisikan pembangunan ulang website di atas **Next.js** dengan:

1. **Struktur halaman dan arsitektur informasi mengikuti iflhub.web.id**: beranda ringkas + subhalaman program lengkap dengan registrasi.
2. **Desain visual NFL tidak berubah**: palet hijau-emas, motif ikat, tipografi Graduate/DM Sans, ilustrasi pohon dan gunungan, komponen kartu/timeline/FAQ yang sama.
3. **Pendaftaran langsung di website** (bukan Google Forms), tersimpan **realtime** ke Google Spreadsheet, dengan esai dibuat sebagai Google Docs dan berkas disimpan di Google Drive, plus **email verifikasi otomatis** lewat Google Apps Script.
4. **Portal panitia privat** untuk mereview berkas pendaftar langsung di website; setiap penilaian ter-update ke Spreadsheet dalam hitungan detik, dan sebaliknya.
5. **Animasi scroll dan kartu** terinspirasi dari eduardbodak.com (implementasi sendiri, tanpa menyalin aset atau kode).

## 2. Latar belakang dan masalah

| Masalah sekarang | Dampak |
|---|---|
| Pendaftaran lewat Google Forms eksternal | Pengalaman terputus dari brand; tidak ada verifikasi email; data berkas tersebar |
| Berkas (esai, CV, twibbon) dikumpulkan lewat tautan Drive buatan pendaftar | Akses sering tertutup, format tidak seragam, panitia harus membuka satu per satu |
| Review dilakukan manual di Sheets/Drive | Lambat, rawan dobel kerja antar reviewer, tidak ada jejak penilaian terpusat |
| Situs satu halaman, konten tersusun di satu scroll panjang | Sulit menampilkan detail program dan status pendaftaran seperti iflhub |
| Animasi hanya fade-in sederhana | Kurang terasa premium dibanding referensi |

## 3. Sasaran, bukan-sasaran, metrik

**Sasaran**
- Calon peserta dapat mendaftar end-to-end di website dalam ≤ 10 menit, termasuk unggah berkas.
- 100% pendaftaran tercatat di Spreadsheet maksimal 5 detik setelah submit; email verifikasi terkirim otomatis.
- Panitia dapat membuka, membaca esai, melihat CV/twibbon, memberi skor dan keputusan tanpa meninggalkan website.
- Tampilan visual NFL identik dengan versi sekarang pada section yang sudah ada.

**Bukan-sasaran (tahap ini)**
- Pembayaran, CMS konten, portal peserta (login peserta), multi-bahasa.
- Penggantian desain, logo, atau copywriting resmi.
- Notifikasi WhatsApp otomatis (hanya tautan grup).

**Metrik sukses**
- Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95 pada beranda.
- Waktu submit → baris muncul di Sheet ≤ 5 dtk (p95); perubahan di portal → Sheet ≤ 5 dtk; perubahan di Sheet → portal ≤ 10 dtk.
- 0 pendaftar ganda per email; 0 berkas tidak valid lolos (tipe/ukuran).

## 4. Pengguna

| Persona | Kebutuhan utama |
|---|---|
| **Calon peserta** (ketua OSIS/MPK/Pramuka/PMR SMA/sederajat, 15–18 th, sebagian besar mobile) | Memahami program, tahu syarat, mendaftar mudah dari ponsel, mendapat konfirmasi jelas |
| **Panitia** (reviewer dan pengambil keputusan, satu peran) | Masuk cukup dengan token universal; antrean pendaftar yang bisa difilter, baca esai + berkas dalam satu layar, beri skor/catatan, tetapkan keputusan (Lolos/Cadangan/Tidak Lolos), kirim email hasil, tidak menabrak rekan panitia lain |

## 5. Arsitektur informasi

Mengikuti pola iflhub.web.id: **beranda ringkas** yang mengarahkan ke **subhalaman program** berisi detail, jadwal, persyaratan, status/form pendaftaran, dan FAQ.

| iflhub.web.id | Padanan NFL | Rute |
|---|---|---|
| Hero (judul, deskripsi, CTA, kartu info jadwal & lokasi) | Hero NFL (judul, subjudul, CTA Jelajahi/Daftar) | `/` |
| Tentang Organisasi | "Apa itu NFL?" + statistik | `/#tentang` |
| Lima Lensa Eksplorasi | Isu yang Diangkat (5 kartu) | `/#isu` |
| Featured Program (NSLC 2026) | Featured Program: **NFL Camp 2026** + status pendaftaran + tautan detail | `/#program` |
| (dokumentasi/testimoni NFL, sudah ada di situs lama) | Cerita Perjalanan | `/#cerita` |
| In Collaboration With | Penyelenggara & mitra | `/#kolaborasi` |
| Subhalaman `/nslc-2026`: hero program + 4 info utama | Hero program + Tanggal, Rangkaian, Sasaran, Format | `/nfl-2026` |
| Empat Dimensi Kegiatan | Kegiatan NFL Camp (kartu bertumpuk) | `/nfl-2026#kegiatan` |
| Paket/Fasilitas Peserta | Benefit Eksklusif | `/nfl-2026#benefit` |
| Rundown | Rangkaian Acara (Pre Camp, Camp, Pasca Camp) | `/nfl-2026#agenda` |
| Timeline Seleksi | Tahapan Seleksi | `/nfl-2026#seleksi` |
| Persyaratan Peserta | Persyaratan & berkas | `/nfl-2026#syarat` |
| Status/Form Pendaftaran + modal "Pendaftaran Berhasil" | Form pendaftaran, kartu status, modal sukses | `/nfl-2026#register` |
| FAQ NSLC | FAQ NFL | `/nfl-2026#faq` |
| — | Verifikasi email | `/verifikasi` |
| — | Portal panitia (privat) | `/panitia` |

Konten yang belum ada di situs lama (mis. tanggal registrasi/seleksi, lokasi camp, grup WhatsApp) **tidak diisi tebakan**; ditampilkan "Akan diumumkan" dan dapat diubah dari satu file konten atau env var.

## 6. Persyaratan fungsional

### 6.1 Situs publik
- **F-1** Semua section lama dipertahankan dengan markup/kelas CSS yang sama (hero, tentang, isu, benefit, rangkaian acara, galeri, testimoni, CTA, FAQ, footer).
- **F-2** Navigasi header: Tentang · Isu · Program · FAQ · Daftar↗. Menu mobile identik dengan sekarang.
- **F-3** Metadata SEO/OG per halaman, `sitemap.xml`, `robots.txt` (portal `noindex`).
- **F-4** Status pendaftaran dikendalikan konfigurasi (`REGISTRATION_OPEN`, `REGISTRATION_DEADLINE`): Buka → form; Tutup → kartu "Pendaftaran Ditutup".

### 6.2 Pendaftaran
Kolom form:

| Bagian | Field | Validasi |
|---|---|---|
| Data diri | Nama lengkap, email aktif, WhatsApp, akun Instagram | Email valid + unik; WA format Indonesia |
| Sekolah | Nama sekolah, kota/kabupaten, **provinsi** (38 provinsi), kelas | Wajib; provinsi menentukan **wilayah sesi Get To Know** secara otomatis |
| Organisasi | Nama organisasi, jabatan (harus ketua/wakil sesuai kriteria), masa jabatan | Wajib |
| Berkas | **Esai motivasi** (diketik, 450–800 kata, penghitung kata langsung), **CV** (PDF ≤ 1,5 MB), **Bukti twibbon** (JPG/PNG/WebP ≤ 2 MB, dikompresi di sisi klien) | Cek tipe via magic bytes + ukuran di server |
| Persetujuan | Data benar; persetujuan pemrosesan data pribadi | Wajib dicentang |

- **F-5** Satu email = satu pendaftaran (cek di Spreadsheet).
- **F-6** Proteksi spam: honeypot, waktu isi minimum, rate limit per IP.
- **F-7** Setelah submit: modal "Pendaftaran Berhasil" berisi ID pendaftaran, instruksi cek email, dan tautan grup WhatsApp (jika dikonfigurasi).
- **F-8** Esai diketik langsung (bukan PDF) agar menjadi Google Docs yang dapat dikomentari panitia; keputusan ini berbeda dari iflhub (PDF) dan dapat diubah.

### 6.3 Verifikasi email
1. Server membuat token bertanda tangan HMAC (berisi ID + kedaluwarsa 48 jam), lalu meminta Apps Script mengirim email bermerek NFL.
2. Pendaftar membuka `/verifikasi?token=…` dan menekan **Konfirmasi Email** (POST, agar tidak terpicu pemindai tautan email).
3. Server memverifikasi, mengubah baris di Sheet: `Email Terverifikasi = Ya`, status `Menunggu Review`. Tidak ada email konfirmasi kedua (menghemat kuota MailApp); halaman hasil verifikasi cukup sebagai konfirmasi.
4. Token kedaluwarsa → halaman menyediakan **kirim ulang** (respons generik, tanpa membocorkan apakah email terdaftar).

### 6.4 Portal panitia (privat)
- **F-9 Akses**: **satu token universal** (env `PANITIA_TOKEN`, minimal 20 karakter) tanpa akun per orang; panitia memasukkan token (dan opsional namanya) di halaman masuk. Token dibandingkan dengan waktu-konstan, sesi berupa cookie `HttpOnly`/`Secure`/`SameSite=Lax` bertanda tangan (JWT HS256, 8 jam) yang kuncinya diturunkan dari `AUTH_SECRET` + token, sehingga **mengganti token mengeluarkan semua sesi**. Tanpa `PANITIA_TOKEN` portal tertutup (fail closed). Semua rute `/panitia/*` dan `/api/panitia/*` dilindungi di lapisan proxy dan di setiap handler (defense in depth). Tanpa sesi → redirect ke halaman token / 401. Percobaan token dibatasi 10 per 15 menit per IP.
- **F-10 Hak akses**: seluruh panitia setara (skor, catatan, semua status, kirim ulang verifikasi, kirim email hasil). Konsekuensi yang diterima: satu token berarti tidak ada pembatasan atau jejak audit per orang; kolom *Direview Oleh* berisi nama yang diketik sendiri (default "Panitia") dan hanya penanda. Bila token bocor atau panitia berganti, ganti `PANITIA_TOKEN`.
- **F-11 Antrean**: tabel pendaftar dengan pencarian (nama/sekolah/email), filter status/wilayah/provinsi, urut skor/waktu, kartu rekap (total, terverifikasi, perlu review, lolos).
- **F-12 Detail**: data diri + sekolah + organisasi, esai (dibaca dari Google Docs), pratinjau CV (PDF tertanam) dan twibbon (gambar), tombol buka di Drive/Docs.
- **F-13 Penilaian**: rubrik skor 1–5 untuk *Esai & motivasi*, *Rekam jejak kepemimpinan (CV)*, *Kontribusi/dampak*, total otomatis; catatan reviewer; status; nama pengisi (dari halaman masuk) + waktu otomatis.
- **F-14 Realtime dua arah**: portal polling tiap 5 detik; tulis dari portal langsung ke Sheet via Sheets API; edit manual di Sheet tampil di portal ≤ 10 dtk. Indikator "Live". Catatan reviewer ditambahkan juga ke Google Docs esai via Docs API.
- **F-15 Konflik**: penyimpanan memakai *optimistic concurrency* (`Diperbarui Pada`); bila reviewer lain sudah mengubah baris, tampil peringatan dan data terbaru, bukan menimpa diam-diam.
- **F-16 Email hasil**: panitia dapat mengirim email Lolos/Cadangan/Tidak Lolos lewat Apps Script (sekali per pendaftar; dicatat di Sheet).

## 7. Integrasi Google

```
Browser ──► Next.js (Node runtime)
              ├─ Sheets API  (service account) ── baca/tulis tabel "Pendaftar"      ┐
              ├─ Docs API    (service account) ── baca esai, tambah catatan reviewer ├─ Google Spreadsheet + folder Drive
              ├─ Drive API   (service account) ── stream CV/twibbon ke portal        ┘
              └─ Apps Script Web App (secret) ─ buat folder+Docs+berkas di Drive (milik akun panitia),
                                               kirim email verifikasi / hasil
Google Sheet ◄── Apps Script (menu "NFL", setup sheet, kirim email hasil massal)
```

**Pembagian peran dan alasannya**
- **Apps Script menulis berkas ke Drive dan mengirim email**, karena berjalan sebagai akun panitia: kuota Drive milik akun tersebut (service account tidak punya kuota penyimpanan untuk Gmail biasa) dan email keluar dari alamat resmi NFL.
- **Sheets API** untuk baca/tulis cepat dan terstruktur; **Docs API** untuk membaca isi esai dan menambah catatan reviewer ke dokumen; **Drive API** untuk menayangkan berkas ke portal secara aman (tidak ada tautan publik).
- Sheet adalah **sumber kebenaran**; website tidak punya database sendiri.

**Skema Sheet `Pendaftar`** (baris 1 = header, dibuat otomatis)

`ID · Waktu Daftar · Nama · Email · WhatsApp · Instagram · Sekolah · Kota/Kab · Provinsi · Wilayah · Kelas · Organisasi · Jabatan · Masa Jabatan · Link Folder · Link Esai (Docs) · Link CV · Link Twibbon · Email Terverifikasi · Waktu Verifikasi · Status Email Verifikasi · Skor Esai · Skor Kepemimpinan · Skor Kontribusi · Total Skor · Status Seleksi · Catatan Reviewer · Direview Oleh · Diperbarui Pada · Email Hasil Terkirim`

**Status Seleksi**: `Menunggu Verifikasi Email → Menunggu Review → Sedang Direview → Lolos | Cadangan | Tidak Lolos`.

**Batasan yang harus diketahui**
- Kuota Sheets API default 60 baca/menit/pengguna → server menyatukan pembacaan dengan cache 4 detik sehingga banyak reviewer tetap aman.
- `MailApp` Gmail biasa **100 penerima/hari** (Workspace 1.500/hari). Bila pendaftar > 100/hari, gunakan akun Workspace UGM; kegagalan terkirim dicatat di `Status Email Verifikasi` dan dapat dikirim ulang dari portal.
- Total berkas per pendaftaran dibatasi 3,5 MB secara bawaan (`MAX_TOTAL_UPLOAD_MB`; CV ≤ 1,5 MB + twibbon ≤ 2 MB). Batas body di Hostinger belum diuji; naikkan hanya setelah dicoba di produksi.

## 8. Animasi dan interaksi (terinspirasi eduardbodak.com)

Seluruh implementasi ditulis sendiri (CSS + JS ringan); satu-satunya pustaka animasi adalah smooth-scroll `lenis` (MIT). Tidak ada aset, kode, atau teks dari eduardbodak.com yang disalin.

| Pola | Penerapan di NFL |
|---|---|
| Smooth scrolling berinersia | Seluruh situs publik; anchor menggulir halus dengan offset header |
| Judul muncul per kata dari balik mask | Judul hero (NUSANTARA / FUTURE / LEADER) dan semua judul section |
| Hero bereaksi terhadap scroll | Judul mengecil dan naik, pohon/gunungan/ring bergerak dengan kecepatan berbeda (parallax) |
| Kartu terbuka dengan *clip-path* + stagger | Kartu isu, benefit, testimoni |
| Kartu menumpuk (sticky stacking) dengan skala turun | Kegiatan NFL Camp pada `/nfl-2026` |
| Sorotan mengikuti kursor + tilt halus pada kartu | Kartu isu dan testimoni (desktop, pointer halus) |
| Angka menghitung naik | Statistik "Tentang" |
| Gambar parallax di dalam bingkai | Featured Program |
| Akordeon dengan transisi tinggi | FAQ dan detail acara |

Aturan: semua animasi dimatikan pada `prefers-reduced-motion`; konten tetap terlihat tanpa JavaScript; hanya `transform`/`opacity`/`clip-path` yang dianimasikan (tanpa layout thrash); tidak ada animasi yang menghalangi navigasi keyboard.

## 9. Keamanan dan privasi

- Data peserta di bawah umur: kumpulkan seperlunya, persetujuan eksplisit, kebijakan privasi singkat di form, akses hanya panitia pemegang token (selaras UU PDP No. 27/2022).
- Berkas tidak pernah dibuat publik; portal menayangkan lewat proxy ber-autentikasi dengan `Cache-Control: private, no-store`.
- Secret (`AUTH_SECRET`, `APPS_SCRIPT_SECRET`, kunci service account) hanya di env server, tidak pernah dikirim ke klien atau di-commit.
- Validasi server-side (zod), pembatasan tipe berkas via magic bytes, sanitasi output (React escape; esai dirender sebagai teks), proteksi formula-injection di Sheet (semua tulisan memakai `valueInputOption: RAW`, sehingga isi yang diawali `= + - @` tidak pernah dievaluasi sebagai rumus), header keamanan (CSP, `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors`), rate limit login dan registrasi, perbandingan secret *timing-safe*.
- Masuk portal: token acak panjang (≥ 20 karakter) dibandingkan lewat hash dengan waktu-konstan, jeda 400 ms tiap kegagalan, pembatasan 10 percobaan/15 menit per IP, portal tertutup bila token belum dikonfigurasi, mengganti token mencabut semua sesi.

## 10. Persyaratan non-fungsional

- **Performa**: halaman publik di-prerender statis; gambar lewat `next/image`; JS animasi di-split dan hanya aktif di klien; `LCP < 2.5 dtk` pada 4G.
- **Aksesibilitas**: WCAG 2.2 AA — fokus terlihat, label form, `aria-live` untuk error/sukses, modal dengan focus trap dan Esc, kontras mengikuti palet asli.
- **Responsif**: breakpoint sama dengan CSS lama (1100px, 760px); form dan portal nyaman di ponsel.
- **Operasional**: driver penyimpanan `google` (produksi) dan `local` (pengembangan/CI, tanpa kredensial); build lolos `lint`, `typecheck`, dan uji unit.

## 11. Konfigurasi (env)

Lihat `.env.example`. Ringkas: `STORAGE_DRIVER`, `SITE_URL`, `AUTH_SECRET`, `PANITIA_TOKEN`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_PRIVATE_KEY`, `GOOGLE_SHEET_ID`, `GOOGLE_DRIVE_FOLDER_ID`, `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`, `REGISTRATION_OPEN`, `REGISTRATION_DEADLINE`, `WHATSAPP_GROUP_URL`. Panduan langkah demi langkah: `docs/SETUP-GOOGLE.md`.

## 12. Rencana rilis

| Tahap | Isi | Kriteria selesai |
|---|---|---|
| M1 | Port situs ke Next.js (kelas CSS sama), struktur beranda + `/nfl-2026` | Tampilan section lama identik pada 3 lebar layar |
| M2 | Animasi scroll/kartu | Reduced-motion & no-JS terverifikasi |
| M3 | Pendaftaran + verifikasi email + driver `local` | E2E lokal lulus |
| M4 | Driver Google + Apps Script | Uji dengan kredensial asli (butuh input Irgi) |
| M5 | Portal panitia | Masuk dengan token, review, simpan, realtime, konflik terverifikasi |
| M6 | Hardening, dokumentasi, deploy | Checklist keamanan lulus |

## 13. Risiko dan asumsi

| Risiko / asumsi | Mitigasi |
|---|---|
| Integrasi Google tidak bisa diuji penuh tanpa kredensial asli | Driver `local` yang berkontrak sama + panduan setup + skrip `setupSheet()`; uji integrasi dilakukan Irgi saat kredensial tersedia |
| Kuota email Gmail 100/hari | Gunakan Workspace; status gagal tercatat; kirim ulang dari portal |
| GitHub Pages tidak bisa menjalankan API route | Hosting di **Hostinger Node.js** (keputusan Irgi); DNS domain perlu diarahkan ke Hostinger saat go-live |
| `gambar-4.jpeg` dirujuk skrip lama tetapi tidak ada di repo | Galeri memakai 4 foto yang ada; tambah berkas lalu daftarkan di `src/content/site.ts` |
| Foto/testimoni masih placeholder | Tetap diberi label placeholder sampai diganti panitia |
| Pelajar menunda sampai menit akhir (lonjakan trafik) | Halaman statis + API ringan; Sheets append atomik |

## 14. Pertanyaan terbuka (butuh keputusan/data dari Irgi)

1. Kredensial Google: service account (Sheets/Docs/Drive API), Spreadsheet & folder Drive target, deployment Apps Script, serta akun pengirim email (Gmail biasa vs Workspace).
2. Siapa saja yang menerima `PANITIA_TOKEN` dan lewat kanal apa (token dibuat dengan `npm run generate-token`).
3. Tanggal registrasi, screening, pengumuman, dan lokasi camp; tautan grup WhatsApp resmi.
4. Konfirmasi berkas wajib (esai, CV, twibbon) dan rentang kata esai (diasumsikan mengikuti iflhub: 450–800 kata).
5. Domain produksi final di Hostinger (`nflugm.com` atau `www.nflugm.id`) untuk `SITE_URL`.
