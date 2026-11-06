import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { VERIFY_TTL_SECONDS, checkVerifyToken, createVerifyToken } from '@/lib/tokens';

const OLD = process.env.AUTH_SECRET;
beforeEach(() => {
  process.env.AUTH_SECRET = 'unit-test-secret-0123456789';
});
afterEach(() => {
  process.env.AUTH_SECRET = OLD;
});

describe('token verifikasi email', () => {
  it('valid dalam masa berlaku', () => {
    const t = createVerifyToken('NFL26-ABC234');
    expect(checkVerifyToken(t)).toEqual({ ok: true, rid: 'NFL26-ABC234' });
  });
  it('kedaluwarsa setelah 48 jam', () => {
    const now = Date.now();
    const t = createVerifyToken('NFL26-ABC234', now);
    const r = checkVerifyToken(t, now + (VERIFY_TTL_SECONDS + 5) * 1000);
    expect(r).toEqual({ ok: false, reason: 'expired', rid: 'NFL26-ABC234' });
  });
  it('menolak token yang dimanipulasi atau ditandatangani rahasia lain', () => {
    const t = createVerifyToken('NFL26-ABC234');
    const [payload, sig] = t.split('.');
    const forged = Buffer.from(JSON.stringify({ rid: 'NFL26-ZZZZZZ', exp: 9_999_999_999 })).toString('base64url');
    expect(checkVerifyToken(`${forged}.${sig}`).ok).toBe(false);
    expect(checkVerifyToken(`${payload}.${sig}x`).ok).toBe(false);
    expect(checkVerifyToken('ngawur').ok).toBe(false);
    expect(checkVerifyToken(`${t}.extra`).ok).toBe(false);
    process.env.AUTH_SECRET = 'rahasia-lain-0123456789abcdef';
    expect(checkVerifyToken(t).ok).toBe(false);
  });
});
