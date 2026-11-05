'use client';

import { useState } from 'react';

export function LoginForm({ next }: { next: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/panitia/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      });
      if (res.ok) {
        window.location.assign(next); // muat penuh agar cookie sesi langsung dipakai server component
        return;
      }
      const body = await res.json().catch(() => ({}));
      setError(body.error || 'Gagal masuk');
    } catch {
      setError('Koneksi terputus. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pt-login-card" onSubmit={onSubmit}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-nfl.png" alt="Nusantara Future Leaders" width={180} height={55} />
      <h1>Portal Panitia</h1>
      <p>Khusus panitia NFL 2026. Masuk untuk meninjau berkas pendaftar.</p>
      {error && <p className="pt-error" role="alert">{error}</p>}
      <label className="pt-field">
        <span>Email</span>
        <input name="email" type="email" required autoComplete="username" autoFocus />
      </label>
      <label className="pt-field">
        <span>Password</span>
        <input name="password" type="password" required autoComplete="current-password" />
      </label>
      <button className="pt-btn pt-btn-primary" type="submit" disabled={busy}>
        {busy ? 'Memeriksa…' : 'Masuk'}
      </button>
    </form>
  );
}
