/**
 * Bantuan alamat email di sisi klien: saran perbaikan salah ketik domain (mis. "gmial.com") dan tautan webmail.
 * Hanya saran: server tetap menjadi sumber kebenaran (format email + verifikasi tautan).
 */

/** Domain populer yang sering salah ketik; saran hanya dibuat bila domain yang diketik BUKAN salah satu dari ini atau KNOWN_OK. */
const POPULAR = ['gmail.com', 'yahoo.com', 'yahoo.co.id', 'outlook.com', 'hotmail.com', 'icloud.com', 'live.com'];

/** Domain sah lain yang mirip domain populer: jangan disarankan ulang (mis. mail.com mirip gmail.com). */
const KNOWN_OK = new Set([
  ...POPULAR,
  'googlemail.com', 'ymail.com', 'rocketmail.com', 'msn.com', 'me.com', 'mac.com', 'mail.com', 'gmx.com', 'aol.com', 'proton.me', 'protonmail.com',
  'zoho.com', 'yandex.com', 'ugm.ac.id', 'mail.ugm.ac.id', 'student.ugm.ac.id', 'yahoo.co.uk', 'yahoo.co.jp', 'hotmail.co.id', 'outlook.co.id',
]);

/** Jarak edit Damerau–Levenshtein (substitusi, sisip, hapus, tukar huruf bersebelahan). */
function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

/** Alamat yang kemungkinan dimaksud pengguna, atau null bila tidak ada dugaan salah ketik. */
export function suggestEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return null;
  const domain = email.slice(at + 1);
  if (KNOWN_OK.has(domain) || !domain.includes('.')) return null;
  let best: string | null = null;
  let bestDistance = Infinity;
  for (const candidate of POPULAR) {
    const dist = editDistance(domain, candidate);
    if (dist < bestDistance) {
      best = candidate;
      bestDistance = dist;
    }
  }
  // Satu kesalahan untuk semua domain; dua kesalahan hanya bila domain cukup panjang agar tidak salah menebak.
  const allowed = domain.length >= 9 ? 2 : 1;
  return best && bestDistance >= 1 && bestDistance <= allowed ? `${email.slice(0, at)}@${best}` : null;
}

const WEBMAIL: Record<string, { name: string; url: string }> = {
  'gmail.com': { name: 'Gmail', url: 'https://mail.google.com/' },
  'googlemail.com': { name: 'Gmail', url: 'https://mail.google.com/' },
  'yahoo.com': { name: 'Yahoo Mail', url: 'https://mail.yahoo.com/' },
  'yahoo.co.id': { name: 'Yahoo Mail', url: 'https://mail.yahoo.com/' },
  'ymail.com': { name: 'Yahoo Mail', url: 'https://mail.yahoo.com/' },
  'outlook.com': { name: 'Outlook', url: 'https://outlook.live.com/mail/' },
  'hotmail.com': { name: 'Outlook', url: 'https://outlook.live.com/mail/' },
  'live.com': { name: 'Outlook', url: 'https://outlook.live.com/mail/' },
  'icloud.com': { name: 'iCloud Mail', url: 'https://www.icloud.com/mail' },
};

/** Tautan webmail untuk domain populer (dibuka di tab baru), atau null bila domain tidak dikenal. */
export function webmailFor(email: string): { name: string; url: string } | null {
  const domain = email.trim().toLowerCase().split('@').pop() ?? '';
  return WEBMAIL[domain] ?? null;
}
