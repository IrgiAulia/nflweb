# Panduan Setup Google dan Hosting (Hostinger Node.js)

Dikerjakan **sekali**, oleh akun Google panitia (disarankan akun Workspace UGM atau akun Gmail khusus NFL). Estimasi 20–30 menit. Selama belum selesai, website tetap berjalan dengan `STORAGE_DRIVER=local` (data di folder `.data`, email ditulis ke `.data/outbox`).

> Bagian Google tidak bisa diuji otomatis tanpa kredensial asli. Setelah selesai, jalankan **Uji akhir** di bagian 7.
> **Jangan menempelkan kunci/rahasia ke chat, issue, atau commit.** Isi langsung di Apps Script dan di pengaturan environment Hostinger.

## 0. Kredensial apa saja yang dibutuhkan

Satu akun Google panitia memiliki semuanya; website mengakses lewat dua pintu: **service account** (API Google) dan **Apps Script Web App** (tulis berkas + kirim email).

| # | Kredensial | Apa itu | Cara mendapatkan | Rahasia? | Disimpan di |
|---|---|---|---|---|---|
| 1 | **Akun Google panitia** | Pemilik Spreadsheet, folder Drive, dan Apps Script. Email verifikasi/hasil keluar dari alamat ini; kuota Drive memakai akun ini | Akun Gmail khusus NFL atau Workspace UGM | Password: ya (jangan dibagikan) | Dipegang panitia |
| 2 | `GOOGLE_SHEET_ID` | ID Spreadsheet "NFL 2026 — Pendaftar" | Bagian URL `…/spreadsheets/d/<ID>/edit` | Tidak (tetapi aksesnya dibatasi) | Env website |
| 3 | `GOOGLE_DRIVE_FOLDER_ID` | ID folder induk berkas pendaftar | Bagian URL `…/folders/<ID>` | Tidak | Env website + Script Property `ROOT_FOLDER_ID` |
| 4 | **Proyek Google Cloud** | Wadah untuk mengaktifkan Sheets, Docs, Drive API dan membuat service account | console.cloud.google.com → New project | Tidak | — |
| 5 | `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Alamat "akun robot" yang dipakai server website | Dari file JSON kunci (`client_email`) | Tidak | Env website + Script Property `SERVICE_ACCOUNT_EMAIL` |
| 6 | `GOOGLE_PRIVATE_KEY` | Kunci pribadi service account | File JSON kunci (`private_key`), diunduh **sekali** | **YA, sangat sensitif** | Hanya env server Hostinger |
| 7 | `APPS_SCRIPT_URL` | Alamat Web App Apps Script (berakhiran `/exec`) | Deploy → New deployment → Web app | Semi (siapa pun yang tahu bisa memanggil, tapi ditolak tanpa #8) | Env website |
| 8 | `APPS_SCRIPT_SECRET` = `APP_SECRET` | Kata sandi bersama website ↔ Apps Script | Buat sendiri: `npm run generate-token` | **YA** | Env website **dan** Script Property `APP_SECRET` (nilai sama) |
| 9 | `PANITIA_TOKEN` | Token universal masuk portal `/panitia` | `npm run generate-token` | **YA** | Env website; dibagikan ke panitia lewat kanal tertutup |
| 10 | `AUTH_SECRET` | Penanda tangan sesi portal dan token verifikasi email | `npm run generate-token` | **YA** | Env website |

**Tidak dibutuhkan**: API key Google, OAuth client ID, atau layar persetujuan OAuth. Service account bekerja tanpa itu; Apps Script cukup diotorisasi sekali oleh akun panitia.

**Siapa boleh apa (prinsip hak minimum)**

| Pelaku | Akses | Cakupan |
|---|---|---|
| Service account (website) | Editor Spreadsheet; Editor folder Drive. API yang dipakai: Sheets (baca/tulis), Docs (baca esai, tambah catatan), Drive (hanya-baca, untuk menayangkan berkas ke portal) | Hanya Spreadsheet dan folder yang dibagikan; tidak ada akses ke Drive lain |
| Apps Script (jalan sebagai akun panitia) | Membuat folder/Docs/berkas di folder induk, kirim email (MailApp), menu Spreadsheet | Dilindungi `APP_SECRET`; menolak semua permintaan tanpa secret |
| Panitia di portal | Satu token universal; semua panitia punya hak yang sama | Hanya data pendaftar; berkas tidak pernah publik |

**Yang sebaiknya dikirim ke Irgi/pengelola, dan yang tidak**: ID Spreadsheet, ID folder, dan email service account boleh dibagikan (bukan rahasia). Kunci privat, `APP_SECRET`, `PANITIA_TOKEN`, dan `AUTH_SECRET` **jangan** dikirim lewat chat; isi sendiri langsung di Hostinger.

---

## 1. Buat Spreadsheet dan folder Drive

1. Buat Spreadsheet baru, beri nama **NFL 2026 — Pendaftar**. Ganti nama tab pertama menjadi `Pendaftar`.
2. Salin ID Spreadsheet dari URL: `https://docs.google.com/spreadsheets/d/`**`<GOOGLE_SHEET_ID>`**`/edit`.
3. Buat folder Drive **NFL 2026 — Berkas**. Salin ID dari URL: `https://drive.google.com/drive/folders/`**`<GOOGLE_DRIVE_FOLDER_ID>`**.

## 2. Aktifkan API dan buat service account

1. Buka <https://console.cloud.google.com/>, buat proyek (mis. `nfl-website`).
2. **APIs & Services → Library**: aktifkan **Google Sheets API**, **Google Docs API**, dan **Google Drive API**.
3. **IAM & Admin → Service Accounts → Create**: nama `nfl-web`. Tidak perlu peran proyek.
4. Buka service account tadi → **Keys → Add key → JSON**. File JSON terunduh.
   - `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → `GOOGLE_PRIVATE_KEY` (tempel apa adanya; `\n` literal boleh)
5. **Bagikan** ke alamat `client_email`:
   - Spreadsheet → **Editor**
   - Folder Drive **NFL 2026 — Berkas** → **Editor** (agar mewarisi ke folder dan dokumen pendaftar)
6. Setelah kunci tersimpan di Hostinger, **hapus file JSON** dari laptop/unduhan.

> Jika kebijakan organisasi Workspace melarang pembuatan kunci service account, minta admin Workspace mengizinkan untuk proyek ini.

## 3. Pasang Apps Script

1. Di Spreadsheet: **Extensions → Apps Script**.
2. Ganti isi `Code.gs` dengan isi [`apps-script/Code.gs`](../apps-script/Code.gs). Buka **Project Settings → Show "appsscript.json"** lalu ganti isinya dengan [`apps-script/appsscript.json`](../apps-script/appsscript.json).
3. **Project Settings → Script properties**, tambahkan:

   | Properti | Nilai |
   |---|---|
   | `APP_SECRET` | Hasil `npm run generate-token`. **Sama persis** dengan `APPS_SCRIPT_SECRET` di website |
   | `ROOT_FOLDER_ID` | ID folder Drive dari langkah 1 |
   | `SITE_URL` | Domain final website, mis. `https://www.nflugm.id` (tautan verifikasi di luar domain ini ditolak) |
   | `SERVICE_ACCOUNT_EMAIL` | `client_email` service account (agar tiap folder pendaftar otomatis dibagikan) |
   | `SENDER_NAME`, `REPLY_TO` | Opsional |
   | `WHATSAPP_GROUP_URL` | Opsional, tautan grup peserta |

4. Pilih fungsi `setupSheet` → **Run** (izinkan otorisasi; layar "app belum diverifikasi" → *Advanced → Go to … (unsafe)*, wajar untuk script milik sendiri). Ini memasang header, validasi skor 1–5 dan dropdown status, pewarnaan status, baris beku, serta trigger `onSheetEdit` (menghitung Total Skor bila panitia mengedit langsung di Sheet).
5. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Salin URL berakhiran `/exec` → `APPS_SCRIPT_URL`.

   Endpoint ini publik tetapi **menolak semua permintaan tanpa `APP_SECRET`**. Setiap mengubah `Code.gs`, pakai **Deploy → Manage deployments → Edit → New version** (URL tetap sama).

## 4. Environment variable website

Lokal: salin `.env.example` menjadi `.env.local`. Produksi: isi di pengaturan environment Hostinger (bagian 6).

```
STORAGE_DRIVER=google
SITE_URL=https://www.nflugm.id            # domain final
AUTH_SECRET=<npm run generate-token>
PANITIA_TOKEN=<npm run generate-token>    # token universal panitia (min. 20 karakter)
GOOGLE_SERVICE_ACCOUNT_EMAIL=…
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=…
GOOGLE_SHEET_TAB=Pendaftar
GOOGLE_DRIVE_FOLDER_ID=…
APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec
APPS_SCRIPT_SECRET=<sama dengan APP_SECRET>
REGISTRATION_OPEN=true
REGISTRATION_DEADLINE=2026-11-20T23:59:00+07:00   # isi setelah ditetapkan
WHATSAPP_GROUP_URL=https://chat.whatsapp.com/…
```

## 5. Akses portal panitia (token universal)

Portal `/panitia` tidak memakai akun per orang. Panitia cukup memasukkan **satu token yang sama** (opsional mengisi nama untuk kolom *Direview Oleh*).

```bash
npm run generate-token     # cetak token acak 32 karakter → PANITIA_TOKEN
```

- Semua panitia punya hak yang sama: lihat pendaftar, skor 1–5, catatan, semua status (*Lolos/Cadangan/Tidak Lolos*), kirim ulang verifikasi, dan kirim email hasil.
- Sesi berlaku 8 jam. **Mengganti `PANITIA_TOKEN` (lalu restart aplikasi) langsung mengeluarkan semua sesi** dan token lama tidak berlaku. Lakukan ini bila token bocor atau panitia berganti.
- Bagikan token lewat kanal tertutup (bukan grup publik). Karena satu token dipakai bersama, nama pada kolom *Direview Oleh* diisi sendiri oleh panitia dan hanya berfungsi sebagai penanda, bukan bukti identitas.
- Tanpa `PANITIA_TOKEN` (atau kurang dari 20 karakter), portal **tertutup sepenuhnya**; halaman login menampilkan "Portal belum dikonfigurasi".
- Percobaan login dibatasi 10 kali per 15 menit per IP.

## 6. Deploy di Hostinger Node.js

Website memakai **API route dan runtime Node**, jadi dijalankan sebagai aplikasi Node.js (bukan hosting statis). Pakai paket Hostinger yang mendukung Node.js (menurut halaman paket Hostinger: Unlimited ke atas atau Cloud; paket hosting biasa tanpa Node.js tidak cukup, dan nama paket bisa berubah):

1. hPanel → **Websites → Add website → Node.js Apps** (nama menu dapat sedikit berbeda).
2. **Import repository GitHub** `nflugm/website` (branch `main`) atau unggah ZIP. Hostinger mendeteksi framework Next.js.
3. Pengaturan build:
   - Node.js versi **20 atau lebih baru** (disarankan 22)
   - Build command: `npm run build`
   - Start command: `npm start` (Next membaca port dari variabel `PORT` yang diberikan Hostinger)
4. **Environment variables**: masukkan seluruh isi bagian 4 (bukan dari file; ketik/tempel di panel). Pastikan `GOOGLE_PRIVATE_KEY` tetap utuh termasuk baris `-----BEGIN/END-----`.
5. Hubungkan domain dan aktifkan SSL (HTTPS wajib; cookie sesi portal bertanda `Secure`). Domain `nflugm.com` saat ini menunjuk GitHub Pages: ubah DNS-nya ke Hostinger setelah aplikasi berjalan, dan samakan `SITE_URL` dengan domain final.
6. Auto-deploy: aktifkan agar setiap merge ke `main` membangun ulang.

Catatan operasional di Hostinger:
- Pembatas laju login dan pendaftaran disimpan di memori proses (cukup untuk satu proses Node). Jika Hostinger menjalankan beberapa instance, batasnya berlaku per instance.
- `MAX_TOTAL_UPLOAD_MB` bawaan 3,5. Batas ukuran body di Hostinger belum diuji; naikkan hanya setelah mencoba unggah CV 1,5 MB + twibbon 2 MB di domain produksi.
- Setelah deploy: buka `/`, `/nfl-2026`, lalu `/panitia` (harus meminta token).

## 7. Uji akhir (checklist)

1. `curl -s -X POST "$APPS_SCRIPT_URL" -H 'Content-Type: application/json' -d '{"secret":"<APP_SECRET>","action":"ping"}'` → `{"ok":true,"data":{"pong":true,"quota":…}}`. Tanpa atau dengan secret salah → `Unauthorized`.
2. Daftar lewat form dengan email Anda sendiri. Pastikan: baris baru muncul di Sheet (status *Menunggu Verifikasi Email*), folder + Docs esai + CV + twibbon ada di Drive, email verifikasi masuk (cek Spam).
3. Klik tautan di email → **Konfirmasi Email**. Sheet: `Email Terverifikasi = Ya`, status *Menunggu Review*.
4. Buka `/panitia` → masukkan token → buka pendaftar → esai terbaca, CV/twibbon tampil → beri skor → **Simpan**. Sheet ter-update seketika; catatan reviewer juga muncul di bagian "CATATAN REVIEWER" pada Docs esai.
5. Ubah sel *Status Seleksi* langsung di Sheet → portal berubah ≤ 10 dtk (badge **Live**).
6. Set *Lolos* di portal → kirim email hasil → kolom *Email Hasil Terkirim* terisi.
7. Ganti `PANITIA_TOKEN`, restart → sesi lama keluar sendiri; token lama ditolak.

## Batasan dan tips operasional

- **Kuota email**: Gmail biasa 100 penerima/hari, Workspace 1.500/hari. Bila gagal, kolom *Status Email Verifikasi* berisi `Gagal …` dan panitia bisa **Kirim ulang** dari portal. Cek sisa kuota dengan aksi `ping`.
- **Kuota Sheets API**: ±60 baca/menit/pengguna; server memakai cache 4 detik dan menggabungkan pembacaan, jadi banyak panitia sekaligus tetap aman.
- **Jangan** menyisipkan kolom di tengah atau mengubah urutan/judul header — urutan kolom adalah kontrak dengan website (`src/lib/google/columns.ts`). Kolom baru ditambahkan di **paling kanan**.
- Edit manual di Sheet aman; bila dua orang mengubah baris yang sama hampir bersamaan, portal menampilkan peringatan konflik alih-alih menimpa.
- Rotasi rahasia: ganti `APP_SECRET` di Apps Script **dan** `APPS_SCRIPT_SECRET` di website bersamaan; ganti `AUTH_SECRET` akan mengeluarkan semua sesi panitia dan membatalkan token verifikasi lama (pendaftar bisa minta kirim ulang).
- Data pendaftar adalah data pribadi (sebagian di bawah umur): batasi akses Spreadsheet/folder hanya ke panitia inti, dan hapus data sesuai kebijakan setelah acara.
