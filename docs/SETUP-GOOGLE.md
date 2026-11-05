# Panduan Setup Google (Sheets · Docs · Drive · Apps Script)

Dikerjakan **sekali**, oleh akun Google panitia (disarankan akun Workspace UGM atau akun Gmail khusus NFL). Estimasi 20–30 menit. Selama belum selesai, website tetap berjalan dengan `STORAGE_DRIVER=local` (data di folder `.data`, email ditulis ke `.data/outbox`).

> Bagian ini tidak bisa diuji otomatis tanpa kredensial asli. Setelah selesai, jalankan **Uji akhir** di bagian 7.

## Gambaran singkat

| Komponen | Dikerjakan oleh | Untuk apa |
|---|---|---|
| Spreadsheet "NFL 2026 — Pendaftar" | Akun panitia | Sumber kebenaran data pendaftar dan penilaian |
| Folder Drive "NFL 2026 — Berkas" | Akun panitia | Induk folder tiap pendaftar (CV, twibbon, Docs esai) |
| **Apps Script** (terikat ke Spreadsheet) | Akun panitia | Membuat folder + Google Docs esai + simpan berkas, kirim email verifikasi/hasil, menu "NFL 2026" |
| **Service account** | Website (server) | Sheets API (baca/tulis), Docs API (baca esai, tambah catatan reviewer), Drive API (tayangkan berkas ke portal) |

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

> Jangan commit file JSON. Simpan hanya di environment variable hosting.

## 3. Pasang Apps Script

1. Di Spreadsheet: **Extensions → Apps Script**.
2. Ganti isi `Code.gs` dengan isi [`apps-script/Code.gs`](../apps-script/Code.gs). Buka **Project Settings → Show "appsscript.json"** lalu ganti isinya dengan [`apps-script/appsscript.json`](../apps-script/appsscript.json).
3. **Project Settings → Script properties**, tambahkan:

   | Properti | Nilai |
   |---|---|
   | `APP_SECRET` | Rahasia acak panjang (`openssl rand -base64 32`). **Sama persis** dengan `APPS_SCRIPT_SECRET` di website |
   | `ROOT_FOLDER_ID` | ID folder Drive dari langkah 1 |
   | `SITE_URL` | mis. `https://www.nflugm.id` (tautan verifikasi di luar domain ini ditolak) |
   | `SERVICE_ACCOUNT_EMAIL` | `client_email` service account (agar tiap folder pendaftar otomatis dibagikan) |
   | `SENDER_NAME`, `REPLY_TO` | Opsional |
   | `WHATSAPP_GROUP_URL` | Opsional, tautan grup peserta |

4. Pilih fungsi `setupSheet` → **Run** (izinkan otorisasi; layar "app belum diverifikasi" → *Advanced → Go to … (unsafe)*, wajar untuk script milik sendiri). Ini memasang header, validasi skor 1–5 dan dropdown status, pewarnaan status, baris beku, serta trigger `onSheetEdit` (menghitung Total Skor bila panitia mengedit langsung di Sheet).
5. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Salin URL berakhiran `/exec` → `APPS_SCRIPT_URL`.

   Endpoint ini publik tetapi **menolak semua permintaan tanpa `APP_SECRET`**. Setiap mengubah `Code.gs`, pakai **Deploy → Manage deployments → Edit → New version** (URL tetap sama).

## 4. Isi environment variable website

Salin `.env.example` menjadi `.env.local` (lokal) atau isi di dasbor hosting (produksi):

```
STORAGE_DRIVER=google
SITE_URL=https://www.nflugm.id
AUTH_SECRET=<openssl rand -base64 48>
PANITIA_ACCOUNTS=[{"email":"…","name":"…","role":"admin","hash":"scrypt$…"}]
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

## 5. Buat akun panitia

Password tidak pernah disimpan polos; hanya hash scrypt.

```bash
npm run hash-password -- "password-kuat-anda"
# → scrypt$<salt>$<hash>
```

Tempel hasilnya ke `PANITIA_ACCOUNTS` (JSON satu baris, satu objek per orang):

| Peran | Hak |
|---|---|
| `reviewer` | Melihat pendaftar, memberi skor 1–5, catatan, status sampai *Sedang Direview* (hanya untuk email yang sudah terverifikasi) |
| `admin` | Semua hak reviewer + status akhir (*Lolos / Cadangan / Tidak Lolos*), kirim email hasil, kirim ulang verifikasi |

Menambah/menghapus akun = ubah env lalu redeploy. Minta tiap orang memakai password unik minimal 12 karakter.

## 6. Deploy

Website memakai **API route dan runtime Node**, jadi **tidak bisa** di GitHub Pages. Pilihan:

- **Vercel** (paling mudah): impor repo, isi env di *Project → Settings → Environment Variables*, arahkan domain. Batas body 4,5 MB → `MAX_TOTAL_UPLOAD_MB=3.5` sudah sesuai.
- **Hostinger Node.js / VPS**: `npm ci && npm run build && npm start` di belakang HTTPS.

Setelah pindah hosting, ubah DNS domain (`CNAME` lama menunjuk GitHub Pages) ke host baru. Set `SITE_URL` sesuai domain final karena dipakai di tautan email.

## 7. Uji akhir (checklist)

1. `curl -s -X POST "$APPS_SCRIPT_URL" -H 'Content-Type: application/json' -d '{"secret":"<APP_SECRET>","action":"ping"}'` → `{"ok":true,"data":{"pong":true,"quota":…}}`. Tanpa atau dengan secret salah → `Unauthorized`.
2. Daftar lewat form dengan email Anda sendiri. Pastikan: baris baru muncul di Sheet (status *Menunggu Verifikasi Email*), folder + Docs esai + CV + twibbon ada di Drive, email verifikasi masuk (cek Spam).
3. Klik tautan di email → **Konfirmasi Email**. Sheet: `Email Terverifikasi = Ya`, status *Menunggu Review*.
4. Login `/panitia` → buka pendaftar → esai terbaca, CV/twibbon tampil → beri skor → **Simpan**. Sheet ter-update seketika; catatan reviewer juga muncul di bagian "CATATAN REVIEWER" pada Docs esai.
5. Ubah sel *Status Seleksi* langsung di Sheet → portal berubah ≤ 10 dtk (badge **Live**).
6. Login admin → set *Lolos* → kirim email hasil → kolom *Email Hasil Terkirim* terisi.

## Batasan dan tips operasional

- **Kuota email**: Gmail biasa 100 penerima/hari, Workspace 1.500/hari. Bila gagal, kolom *Status Email Verifikasi* berisi `Gagal …` dan admin bisa **Kirim ulang** dari portal. Cek sisa kuota dengan aksi `ping`.
- **Kuota Sheets API**: ±60 baca/menit/pengguna; server memakai cache 4 detik dan menggabungkan pembacaan, jadi puluhan reviewer tetap aman.
- **Jangan** menyisipkan kolom di tengah atau mengubah urutan/judul header — urutan kolom adalah kontrak dengan website (`src/lib/google/columns.ts`). Kolom baru ditambahkan di **paling kanan**.
- Edit manual di Sheet aman; bila dua orang mengubah baris yang sama hampir bersamaan, portal menampilkan peringatan konflik alih-alih menimpa.
- Rotasi rahasia: ganti `APP_SECRET` di Apps Script **dan** `APPS_SCRIPT_SECRET` di website bersamaan; untuk `AUTH_SECRET`, semua sesi panitia otomatis keluar dan token verifikasi lama tidak berlaku (pendaftar bisa minta kirim ulang).
- Data pendaftar adalah data pribadi (sebagian di bawah umur): batasi akses Spreadsheet/folder hanya ke panitia inti, dan hapus data sesuai kebijakan setelah acara.
