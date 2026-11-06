'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiFailure, resendVerification, verifyEmail } from '@/lib/client/api';

type State = 'ready' | 'working' | 'verified' | 'already' | 'expired' | 'invalid' | 'error';

/**
 * Verifikasi memakai tombol (POST), bukan efek otomatis saat halaman dibuka,
 * agar pemindai tautan di klien email tidak memverifikasi atas nama pendaftar.
 */
export function VerifyClient() {
  // Situs statis: token dibaca dari query string di browser (/verifikasi/?token=…), bukan di server.
  const token = useSearchParams().get('token') ?? '';
  const [state, setState] = useState<State>(token ? 'ready' : 'invalid');
  const [name, setName] = useState('');
  const [resendMsg, setResendMsg] = useState('');
  const [resending, setResending] = useState(false);

  async function confirm() {
    setState('working');
    try {
      const data = await verifyEmail(token);
      setName(data.name || '');
      setState(data.status === 'already' ? 'already' : 'verified');
    } catch (err) {
      if (err instanceof ApiFailure && (err.code === 'expired' || err.code === 'invalid')) setState(err.code);
      else setState('error');
    }
  }

  async function resend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email') || '');
    setResending(true);
    setResendMsg('');
    try {
      const data = await resendVerification(email);
      setResendMsg(data.message || 'Permintaan diproses.');
    } catch (err) {
      setResendMsg(err instanceof ApiFailure ? err.message : 'Koneksi terputus. Coba lagi.');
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
