'use client';

import Link from 'next/link';
import { useState } from 'react';

type State = 'ready' | 'working' | 'verified' | 'already' | 'expired' | 'invalid' | 'error';

/**
 * Verifikasi memakai tombol (POST), bukan efek otomatis saat halaman dibuka,
 * agar pemindai tautan di klien email tidak memverifikasi atas nama pendaftar.
 */
export function VerifyClient({ token }: { token: string }) {
  const [state, setState] = useState<State>(token ? 'ready' : 'invalid');
  const [name, setName] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [resending, setResending] = useState(false);

  async function confirm() {
    setState('working');
    try {
      const res = await fetch('/api/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setName(data.name || '');
        setState(data.status === 'already' ? 'already' : 'verified');
      } else setState(data.status === 'expired' ? 'expired' : data.status === 'error' ? 'error' : 'invalid');
    } catch {
      setState('error');
    }
  }

  async function resend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email') || '');
    setResending(true);
    setResendMsg('');
    try {
      const res = await fetch('/api/register/resend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
      const data = await res.json().catch(() => ({}));
      setResendMsg(data.message || data.error || 'Permintaan diproses.');
    } catch {
      setResendMsg('Koneksi terputus. Coba lagi.');
    } finally {
      setResending(false);
    }
  }

  const ok = state === 'verified' || state === 'already';
  const bad = state === 'expired' || state === 'invalid' || state === 'error';

  return (
    <div className={`verify-card${ok ? ' is-ok' : ''}${bad ? ' is-bad' : ''}`} role="status" aria-live="polite">
      <div className="verify-icon" aria-hidden="true">
        {ok ? '✓' : bad ? '!' : '✉'}
      </div>

      {state === 'ready' && (
        <>
          <h1>Konfirmasi Email Anda</h1>
          <p>Tekan tombol di bawah untuk memverifikasi alamat email pendaftaran NFL 2026.</p>
          <button className="button button-forest" type="button" onClick={confirm}>
            Konfirmasi Email
          </button>
        </>
      )}
      {state === 'working' && (
        <>
          <h1>Memverifikasi…</h1>
          <p>Mohon tunggu sebentar.</p>
        </>
      )}
      {ok && (
        <>
          <h1>{state === 'already' ? 'Email Sudah Terverifikasi' : 'Email Berhasil Diverifikasi'}</h1>
          <p>
            {name ? `Terima kasih, ${name}. ` : ''}
            Pendaftaran Anda kini masuk antrean review panitia. Hasil seleksi akan dikirim ke email ini.
          </p>
          <Link className="button button-forest" href="/">
            Kembali ke Beranda
          </Link>
        </>
      )}
      {(state === 'expired' || state === 'invalid' || state === 'error') && (
        <>
          <h1>{state === 'expired' ? 'Tautan Kedaluwarsa' : state === 'error' ? 'Verifikasi Belum Berhasil' : 'Tautan Tidak Valid'}</h1>
          <p>
            {state === 'error'
              ? 'Terjadi gangguan saat memverifikasi. Coba lagi beberapa saat lagi.'
              : 'Minta tautan verifikasi baru dengan memasukkan email yang Anda gunakan saat mendaftar.'}
          </p>
          {state === 'error' && token && (
            <button className="button button-forest" type="button" onClick={confirm}>
              Coba Lagi
            </button>
          )}
          <form onSubmit={resend}>
            <div className="field">
              <label htmlFor="resend-email">Email pendaftaran</label>
              <input id="resend-email" name="email" type="email" required autoComplete="email" />
            </div>
            <button className="button button-forest" type="submit" disabled={resending}>
              {resending ? 'Mengirim…' : 'Kirim Ulang Tautan'}
            </button>
            {resendMsg && <p className="field-hint" role="status">{resendMsg}</p>}
          </form>
        </>
      )}
    </div>
  );
}
