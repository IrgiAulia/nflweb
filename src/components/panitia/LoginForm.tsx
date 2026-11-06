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
        body: JSON.stringify({ token: form.get('token'), name: form.get('name') }),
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
      <div className="pt-login-brand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-nfl.png" alt="Nusantara Future Leaders" width={180} height={55} />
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
