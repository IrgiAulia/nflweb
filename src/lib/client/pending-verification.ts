/**
 * Pendaftaran yang emailnya belum terverifikasi, disimpan di browser pendaftar agar status/kirim ulang/ganti email
 * tetap tersedia setelah dialog ditutup atau halaman dimuat ulang. `receipt` adalah tanda terima bertanda tangan
 * dari server (bukan rahasia akun); hanya memberi akses ke pendaftaran ini.
 */
const KEY = 'nfl-2026-pending-v1';

export interface PendingVerification {
  id: string;
  email: string;
  receipt: string;
  /** Apakah email verifikasi awal terkirim (false = pendaftar perlu menekan "Kirim ulang"). */
  emailSent: boolean;
  /** Waktu (ms) email verifikasi terakhir dikirim; dipakai untuk jeda kirim ulang. 0 = tidak diketahui. */
  sentAt: number;
}

export function loadPending(): PendingVerification | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<PendingVerification>;
    if (typeof v.id === 'string' && typeof v.email === 'string' && typeof v.receipt === 'string') {
      return { id: v.id, email: v.email, receipt: v.receipt, emailSent: v.emailSent !== false, sentAt: typeof v.sentAt === 'number' ? v.sentAt : 0 };
    }
  } catch {
    /* penyimpanan tidak tersedia atau rusak */
  }
  return null;
}

export function savePending(p: PendingVerification): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* abaikan: pendaftar tetap bisa memakai dialog yang sedang terbuka */
  }
}

export function clearPending(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}
