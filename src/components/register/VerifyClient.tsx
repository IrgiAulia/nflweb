'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { VerificationPanel } from '@/components/register/VerificationPanel';
import { ApiFailure, resendByToken, resendVerification, verifyEmail } from '@/lib/client/api';
import { clearPending, loadPending, savePending, type PendingVerification } from '@/lib/client/pending-verification';
import { useCountdown } from '@/lib/client/use-countdown';

type State = 'ready' | 'working' | 'verified' | 'already' | 'expired' | 'replaced' | 'invalid' | 'error';

/** Formulir minta tautan baru lewat email yang diketik (jawaban generik, tidak membocorkan email mana yang terdaftar). */
function EmailResendForm() {
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const cooldown = useCountdown();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get('email') || '');
    setBusy(true);
    setMsg('');
    try {
      const data = await resendVerification(email);
      cooldown.start(60);
      setMsg(data.message || 'Permintaan diproses.');
    } catch (err) {
      setMsg(err instanceof ApiFailure ? err.message : 'Koneksi terputus. Coba lagi.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)}>
      <div className="field">
        <label htmlFor="resend-email">Email pendaftaran</label>
        <input id="resend-email" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" />
      </div>
      <button className="button" type="submit" disabled={busy || cooldown.left > 0}>
        {busy ? 'Mengirim…' : cooldown.left > 0 ? `Kirim Ulang Tautan (${cooldown.left} dtk)` : 'Kirim Ulang Tautan'}
      </button>
      {msg && (
        <p className="field-hint" role="status">
          {msg}
        </p>
      )}
    </form>
  );
}

/**
 * Verifikasi memakai tombol (POST), bukan efek otomatis saat halaman dibuka,
 * agar pemindai tautan di klien email tidak memverifikasi atas nama pendaftar.
 */
export function VerifyClient() {
  // Situs statis: token dibaca dari query string di browser (/verifikasi/?token=…), bukan di server.
  const token = useSearchParams().get('token') ?? '';
  const [state, setState] = useState<State>('ready');
  const [name, setName] = useState('');
  // Pendaftaran yang tersimpan di browser ini (undefined = belum dibaca). Dipakai saat halaman dibuka tanpa token.
  const [pending, setPending] = useState<PendingVerification | null | undefined>(undefined);
  const [settled, setSettled] = useState(false);
  // Minta tautan baru dengan satu klik lewat tautan lama (kedaluwarsa pun cukup sebagai bukti).
  const [renewBusy, setRenewBusy] = useState(false);
  const [renewMsg, setRenewMsg] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const renewCooldown = useCountdown();

  useEffect(() => {
    const t = window.setTimeout(() => setPending(loadPending()), 0);
    return () => window.clearTimeout(t);
  }, []);

  async function confirm() {
    setState('working');
    try {
      const data = await verifyEmail(token);
      setName(data.name || '');
      setState(data.status === 'already' ? 'already' : 'verified');
      if (loadPending()?.id === data.id) clearPending();
    } catch (err) {
      if (err instanceof ApiFailure && (err.code === 'expired' || err.code === 'invalid' || err.code === 'replaced')) setState(err.code);
      else setState('error');
    }
  }

  async function renew() {
    if (renewBusy || renewCooldown.left > 0) return;
    setRenewBusy(true);
    setRenewMsg(null);
    try {
      const r = await resendByToken(token);
      if (r.status === 'already') {
        setState('already');
        return;
      }
      renewCooldown.start(r.retryAfter ?? 60);
      setRenewMsg({ tone: 'ok', text: `Tautan baru dikirim ke ${r.email ?? 'email pendaftaran Anda'}. Buka email tersebut dan tekan Verifikasi Email.` });
    } catch (err) {
      if (err instanceof ApiFailure) {
        const retry = Number(err.extra.retryAfter);
        if (err.code === 'rate' && retry > 0 && retry <= 600) renewCooldown.start(retry);
        setRenewMsg({ tone: 'bad', text: err.message });
      } else {
        setRenewMsg({ tone: 'bad', text: 'Koneksi terputus. Coba lagi.' });
      }
    } finally {
      setRenewBusy(false);
    }
  }

  // Tanpa token: tampilkan status pendaftaran dari browser ini, atau formulir minta tautan lewat email.
  if (!token) {
    if (pending === undefined) return <div className="verify-card" aria-busy="true" />;
    if (pending && pending.receipt) {
      return (
        <div className="verify-card" role="region" aria-label="Status verifikasi email">
          <div className="verify-icon" aria-hidden="true">
            {settled ? '✓' : '✉'}
          </div>
          <h1>{settled ? 'Pendaftaran Tercatat' : 'Menunggu Verifikasi Email'}</h1>
          <p>
            Pendaftaran <strong>{pending.id}</strong>
          </p>
          <VerificationPanel
            pending={pending}
            onChange={(next) => {
              setPending(next);
              savePending(next);
            }}
            onVerified={() => {
              clearPending();
              setSettled(true);
            }}
            onForget={() => {
              clearPending();
              setSettled(true);
            }}
          />
        </div>
      );
    }
    return (
      <div className="verify-card is-bad" role="status" aria-live="polite">
        <div className="verify-icon" aria-hidden="true">
          ✉
        </div>
        <h1>Minta Tautan Verifikasi</h1>
        <p>Masukkan email yang Anda gunakan saat mendaftar. Jika terdaftar dan belum terverifikasi, tautan verifikasi baru akan dikirim.</p>
        <EmailResendForm />
      </div>
    );
  }

  const ok = state === 'verified' || state === 'already';
  const bad = state === 'expired' || state === 'invalid' || state === 'replaced' || state === 'error';

  return (
    <div className={`verify-card${ok ? ' is-ok' : ''}${bad ? ' is-bad' : ''}`} role="status" aria-live="polite">
      <div className="verify-icon" aria-hidden="true">
        {ok ? '✓' : bad ? '!' : '✉'}
      </div>

      {state === 'ready' && (
        <>
          <h1>Konfirmasi Email Anda</h1>
          <p>Tekan tombol di bawah untuk memverifikasi alamat email pendaftaran NFL 2026.</p>
          <button className="button" type="button" onClick={() => void confirm()}>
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
          <Link className="button" href="/">
            Kembali ke Beranda
          </Link>
        </>
      )}
      {bad && (
        <>
          <h1>
            {state === 'expired' ? 'Tautan Kedaluwarsa' : state === 'error' ? 'Verifikasi Belum Berhasil' : state === 'replaced' ? 'Tautan Sudah Tidak Berlaku' : 'Tautan Tidak Valid'}
          </h1>
          <p>
            {state === 'error'
              ? 'Terjadi gangguan saat memverifikasi. Coba lagi beberapa saat lagi.'
              : state === 'expired'
                ? 'Tautan ini sudah lewat masa berlakunya. Kami bisa mengirim tautan baru ke email yang Anda daftarkan.'
                : state === 'replaced'
                  ? 'Alamat email pendaftaran ini sudah diganti. Gunakan tautan di email terbaru yang kami kirim.'
                  : 'Tautan ini tidak dikenali. Minta tautan baru dengan memasukkan email yang Anda gunakan saat mendaftar.'}
          </p>
          {state === 'error' && (
            <button className="button" type="button" onClick={() => void confirm()}>
              Coba Lagi
            </button>
          )}
          {state === 'expired' && (
            <>
              <button className="button" type="button" onClick={() => void renew()} disabled={renewBusy || renewCooldown.left > 0}>
                {renewBusy ? 'Mengirim…' : renewCooldown.left > 0 ? `Kirim Tautan Baru (${renewCooldown.left} dtk)` : 'Kirim Tautan Baru'}
              </button>
              {renewMsg && (
                <p className={`vp-msg is-${renewMsg.tone}`} role="status">
                  {renewMsg.text}
                </p>
              )}
            </>
          )}
          {state !== 'error' && (
            <details className="verify-more" open={state !== 'expired'}>
              <summary>{state === 'expired' ? 'Atau pakai alamat email lain' : 'Minta tautan lewat email'}</summary>
              <EmailResendForm />
            </details>
          )}
        </>
      )}
    </div>
  );
}
