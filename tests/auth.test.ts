import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/auth/password';
import { createSessionToken, readSessionToken } from '@/lib/auth/session';
import { rateLimit, resetRateLimit } from '@/lib/rate-limit';

const OLD = process.env.AUTH_SECRET;
beforeEach(() => {
  process.env.AUTH_SECRET = 'unit-test-secret-0123456789';
});
afterEach(() => {
  process.env.AUTH_SECRET = OLD;
});

describe('password', () => {
  it('hash scrypt berbeda tiap kali (salt) dan hanya cocok dengan password benar', async () => {
    const a = await hashPassword('AdminPass-12345');
    const b = await hashPassword('AdminPass-12345');
    expect(a).not.toBe(b);
    expect(a.startsWith('scrypt$')).toBe(true);
    expect(await verifyPassword('AdminPass-12345', a)).toBe(true);
    expect(await verifyPassword('salah', a)).toBe(false);
    expect(await verifyPassword('x', 'bukan-hash')).toBe(false);
  });
});

describe('sesi panitia (JWT)', () => {
  const s = { email: 'rev@nfl.test', name: 'Reviewer Satu', role: 'reviewer' as const };
  it('membuat dan membaca kembali sesi', async () => {
    expect(await readSessionToken(await createSessionToken(s))).toEqual(s);
  });
  it('menolak token kosong, rusak, atau dari rahasia lain', async () => {
    expect(await readSessionToken(undefined)).toBeNull();
    expect(await readSessionToken('a.b.c')).toBeNull();
    const t = await createSessionToken(s);
    process.env.AUTH_SECRET = 'rahasia-lain-0123456789abcdef';
    expect(await readSessionToken(t)).toBeNull();
  });
});

describe('rateLimit', () => {
  it('menolak setelah melewati batas dalam jendela waktu, dapat direset', () => {
    const k = 'unit:test';
    resetRateLimit(k);
    expect([1, 2, 3].map(() => rateLimit(k, 3, 60_000).ok)).toEqual([true, true, true]);
    const blocked = rateLimit(k, 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    resetRateLimit(k);
    expect(rateLimit(k, 3, 60_000).ok).toBe(true);
  });
});
