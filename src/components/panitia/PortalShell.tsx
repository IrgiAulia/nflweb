'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { isUnauthorized } from '@/lib/client/api';
import { clearSession, useStoredSession } from '@/lib/client/session';

interface PortalContext {
  session: string;
  name: string;
  signOut: () => void;
  /** Menangani galat API: bila sesi ditolak → keluar ke halaman login dan mengembalikan true. */
  handleAuthError: (err: unknown) => boolean;
}

const Ctx = createContext<PortalContext | null>(null);

export function usePortal(): PortalContext {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePortal harus dipakai di dalam PortalShell');
  return v;
}

/**
 * Pembungkus seluruh halaman portal. Situs ini statis (tanpa server), jadi gerbang di sini hanya soal kenyamanan:
 * data pendaftar tidak pernah ada di halaman; setiap aksi tetap diperiksa ulang oleh Apps Script dengan sesi bertanda tangan.
 */
export function PortalShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useStoredSession(); // undefined = masih hidrasi, null = tidak ada sesi

  const toLogin = useCallback(() => {
    const here = window.location.pathname + window.location.search;
    router.replace(`/panitia/login/?next=${encodeURIComponent(here)}`);
  }, [router]);

  useEffect(() => {
    if (session === null) toLogin();
  }, [session, toLogin]);

  const signOut = useCallback(() => {
    clearSession();
    router.replace('/panitia/login/');
  }, [router]);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (!isUnauthorized(err)) return false;
      clearSession();
      toLogin();
      return true;
    },
    [toLogin],
  );

  const value = useMemo<PortalContext | null>(() => (session ? { session: session.session, name: session.name, signOut, handleAuthError } : null), [session, signOut, handleAuthError]);

  if (!value) return <p className="pt-muted" style={{ padding: 40, textAlign: 'center' }}>Memeriksa sesi…</p>;
  // Tolak ditanam dalam iframe (GitHub Pages tidak bisa mengirim header frame-ancestors).
  if (window.self !== window.top) return null;

  return (
    <Ctx.Provider value={value}>
      <div className="pt-shell">
      <header className="pt-header">
        <div className="pt-header-inner">
          <Link href="/panitia/" className="pt-brand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/logo-nfl-503.webp" srcSet="/img/logo-nfl-320.webp 320w, /img/logo-nfl-503.webp 503w" sizes="120px" alt="Nusantara Future Leaders" width={120} height={36} />
            <span>Portal Panitia</span>
          </Link>
          <div className="pt-user">
            <span>{value.name}</span>
            <button className="pt-btn" onClick={signOut}>
              Keluar
            </button>
          </div>
        </div>
      </header>
      <main className="pt-main">{children}</main>
      </div>
    </Ctx.Provider>
  );
}
