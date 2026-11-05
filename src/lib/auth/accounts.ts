import 'server-only';
import { z } from 'zod';
import { verifyPassword } from '@/lib/auth/password';
import type { Role } from '@/lib/registration/types';

const accountSchema = z.object({
  email: z.string().trim().toLowerCase(),
  name: z.string().trim().min(1),
  role: z.enum(['admin', 'reviewer']),
  hash: z.string().startsWith('scrypt$'),
});
export type PanitiaAccount = z.infer<typeof accountSchema>;

let cache: { raw: string; accounts: PanitiaAccount[] } | null = null;

export function loadAccounts(): PanitiaAccount[] {
  const raw = process.env.PANITIA_ACCOUNTS || '[]';
  if (cache?.raw === raw) return cache.accounts;
  let accounts: PanitiaAccount[] = [];
  try {
    const parsed = z.array(accountSchema).safeParse(JSON.parse(raw));
    if (parsed.success) accounts = parsed.data;
    else console.error('[auth] PANITIA_ACCOUNTS tidak valid:', z.prettifyError(parsed.error));
  } catch {
    console.error('[auth] PANITIA_ACCOUNTS bukan JSON yang valid');
  }
  cache = { raw, accounts };
  return accounts;
}

// Hash palsu agar waktu respons tidak membocorkan apakah email terdaftar.
const DUMMY_HASH = 'scrypt$00000000000000000000000000000000$' + '00'.repeat(64);

export async function authenticate(email: string, password: string): Promise<{ email: string; name: string; role: Role } | null> {
  const account = loadAccounts().find((a) => a.email === email.trim().toLowerCase());
  const ok = await verifyPassword(password, account?.hash ?? DUMMY_HASH);
  if (!account || !ok) return null;
  return { email: account.email, name: account.name, role: account.role };
}
