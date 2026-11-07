'use client';

/**
 * Sesi portal panitia disimpan di sessionStorage (hilang saat tab ditutup, tidak terkirim otomatis ke server mana pun).
 * Sesi hanya penanda tangan HMAC dari Apps Script; keabsahannya SELALU diperiksa ulang oleh Apps Script di tiap aksi.
 */
export interface PanitiaSession {
  session: string;
  name: string;
  expiresAt: number;
}

import { useSyncExternalStore } from 'react';
import { clearPortalCache } from '@/lib/client/portal-cache';

const KEY = 'nfl-panitia-session-v1';
const EVENT = 'nfl-panitia-session-change';

function parse(raw: string | null): PanitiaSession | null {
  try {
    if (!raw) return null;
    const s = JSON.parse(raw) as Partial<PanitiaSession>;
    if (typeof s.session !== 'string' || typeof s.name !== 'string' || typeof s.expiresAt !== 'number') return null;
    if (s.expiresAt <= Date.now()) return null;
    return s as PanitiaSession;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function loadSession(): PanitiaSession | null {
  return parse(readRaw());
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('storage', cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** `undefined` selama hidrasi (belum boleh menyimpulkan apa pun), lalu sesi tersimpan atau `null`. */
export function useStoredSession(): PanitiaSession | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(subscribe, readRaw, () => undefined);
  if (raw === undefined) return undefined;
  return parse(raw);
}

export function saveSession(s: PanitiaSession): void {
  clearPortalCache(); // data milik sesi sebelumnya tidak boleh terbawa
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* penyimpanan diblokir: sesi hanya berlaku sampai halaman dimuat ulang */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function clearSession(): void {
  clearPortalCache();
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
  window.dispatchEvent(new Event(EVENT));
}

/** Tujuan setelah login hanya boleh halaman portal yang dikenal (cegah open redirect). */
export function safeNext(next: string | null | undefined): string {
  if (typeof next === 'string' && /^\/panitia\/(?:(?:pendaftar\/)?\?id=NFL26-[A-Z2-9]{6})?$/.test(next)) return next;
  return '/panitia/';
}
