'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ApiFailure, panitiaLogin } from '@/lib/client/api';
import { safeNext, saveSession, useStoredSession } from '@/lib/client/session';

export function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const stored = useStoredSession(); // undefined = masih hidrasi

  useEffect(() => {
    if (stored && window.self === window.top) router.replace(next);
  }, [stored, next, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const res = await panitiaLogin(String(form.get('token') ?? ''), String(form.get('name') ?? ''));
      saveSession({ session: res.session, name: res.name, expiresAt: res.expiresAt });
      router.replace(next);
    } catch (err) {
      setError(err instanceof ApiFailure ? err.message : 'Gagal masuk');
    } finally {
      setBusy(false);
    }
  }

  // Tolak ditanam dalam iframe (GitHub Pages tidak bisa mengirim header frame-ancestors).
  if (stored === undefined || window.self !== window.top) return null;

  return (
    <form className="pt-login-card" onSubmit={onSubmit}>
      <div className="pt-login-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/logo-nfl-503.webp" srcSet="/img/logo-nfl-320.webp 320w, /img/logo-nfl-503.webp 503w" sizes="180px" alt="Nusantara Future Leaders" width={180} height={55} />
      </div>
      <h1>Portal Panitia</h1>
      <p>Khusus panitia NFL 2026. Masukkan token akses untuk meninjau berkas pendaftar.</p>
      {error && <p className="pt-error" role="alert">{error}</p>}
      <label className="pt-field">
        <span>Token akses</span>
        <input name="token" type="password" required autoComplete="current-password" spellCheck={false} autoFocus />
      </label>
      <label className="pt-field">
        <span>Nama Anda <small>(opsional, tercatat di kolom &quot;Direview Oleh&quot;)</small></span>
        <input name="name" type="text" maxLength={60} autoComplete="name" placeholder="mis. Rina" />
      </label>
      <button className="pt-btn pt-btn-primary" type="submit" disabled={busy}>
        {busy ? 'Memeriksa…' : 'Masuk'}
      </button>
    </form>
  );
}
