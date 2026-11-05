import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createSessionToken, readSessionToken } from '@/lib/auth/session';
import { checkPanitiaToken, cleanReviewerName, panitiaToken } from '@/lib/auth/token';
import { rateLimit, resetRateLimit } from '@/lib/rate-limit';

const OLD = { secret: process.env.AUTH_SECRET, token: process.env.PANITIA_TOKEN };
const TOKEN = 'token-universal-panitia-0123456789';
beforeEach(() => {
  process.env.AUTH_SECRET = 'unit-test-secret-0123456789';
  process.env.PANITIA_TOKEN = TOKEN;
});
afterEach(() => {
  process.env.AUTH_SECRET = OLD.secret;
  process.env.PANITIA_TOKEN = OLD.token;
});

describe('token universal panitia', () => {
  it('hanya menerima token yang persis sama (spasi di tepi diabaikan)', () => {
    expect(checkPanitiaToken(TOKEN)).toBe(true);
    expect(checkPanitiaToken(`  ${TOKEN}\n`)).toBe(true);
    expect(checkPanitiaToken(TOKEN + 'x')).toBe(false);
    expect(checkPanitiaToken(TOKEN.slice(0, -1))).toBe(false);
    expect(checkPanitiaToken('')).toBe(false);
  });
  it('fail closed: tanpa token atau token < 20 karakter, tidak ada yang bisa masuk', () => {
    process.env.PANITIA_TOKEN = '';
    expect(panitiaToken()).toBeNull();
    expect(checkPanitiaToken('')).toBe(false);
    process.env.PANITIA_TOKEN = 'pendek-123';
    expect(panitiaToken()).toBeNull();
    expect(checkPanitiaToken('pendek-123')).toBe(false);
  });
  it('merapikan nama pengisi', () => {
    expect(cleanReviewerName('  Rina \n  Putri ')).toBe('Rina Putri');
    expect(cleanReviewerName('')).toBe('Panitia');
    expect(cleanReviewerName(undefined)).toBe('Panitia');
    expect(cleanReviewerName('a'.repeat(200))).toHaveLength(60);
    expect(cleanReviewerName('Ra\u0000ni')).toBe('Ra ni');
  });
});

describe('sesi panitia (JWT)', () => {
  it('membuat dan membaca kembali sesi', async () => {
    expect(await readSessionToken(await createSessionToken({ name: 'Rina' }))).toEqual({ name: 'Rina' });
  });
  it('menolak token kosong, rusak, atau dari AUTH_SECRET lain', async () => {
    expect(await readSessionToken(undefined)).toBeNull();
    expect(await readSessionToken('a.b.c')).toBeNull();
    const t = await createSessionToken({ name: 'Rina' });
    process.env.AUTH_SECRET = 'rahasia-lain-0123456789abcdef';
    expect(await readSessionToken(t)).toBeNull();
  });
  it('mengganti PANITIA_TOKEN membuat semua sesi lama tidak berlaku', async () => {
    const t = await createSessionToken({ name: 'Rina' });
    process.env.PANITIA_TOKEN = 'token-baru-panitia-9876543210';
    expect(await readSessionToken(t)).toBeNull();
  });
  it('tanpa PANITIA_TOKEN semua sesi ditolak', async () => {
    const t = await createSessionToken({ name: 'Rina' });
    process.env.PANITIA_TOKEN = '';
    expect(await readSessionToken(t)).toBeNull();
    await expect(createSessionToken({ name: 'Rina' })).rejects.toThrow();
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
