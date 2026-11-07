'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiFailure, changeEmail, checkVerification, resendByReceipt } from '@/lib/client/api';
import type { PendingVerification } from '@/lib/client/pending-verification';
import { useCountdown } from '@/lib/client/use-countdown';
import { suggestEmail, webmailFor } from '@/lib/registration/email';

const POLL_FIRST_MS = 5_000;
const POLL_EVERY_MS = 8_000;
const POLL_GIVE_UP_MS = 15 * 60_000;
const COOLDOWN_SECONDS = 60;

interface Props {
  pending: PendingVerification;
  /** Dipanggil saat email diganti atau email dikirim ulang (simpan ke penyimpanan lokal). */
  onChange: (next: PendingVerification) => void;
  /** Email terverifikasi (di tab/perangkat mana pun). */
  onVerified: () => void;
  /** Server tidak mengenali pendaftaran ini lagi: lupakan data lokal. */
  onForget: () => void;
}

type Phase = 'waiting' | 'verified' | 'missing';
type Busy = 'resend' | 'change' | 'check' | null;

/**
 * Status verifikasi email untuk pendaftar: memperbarui diri saat tautan di email dibuka (di perangkat mana pun),
 * kirim ulang dengan jeda, ganti email bila salah ketik, dan pintasan ke webmail.
 */
export function VerificationPanel({ pending, onChange, onVerified, onForget }: Props) {
  const { receipt, email } = pending;
  const [phase, setPhase] = useState<Phase>('waiting');
  const [sent, setSent] = useState(pending.emailSent);
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);
  const [changing, setChanging] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [fieldError, setFieldError] = useState('');
  const cooldown = useCountdown();
  const { start: startCooldown } = cooldown;
  const callbacks = useRef({ onVerified, onForget });
  useEffect(() => {
    callbacks.current = { onVerified, onForget };
  });

  // Email awal baru saja dikirim: jangan langsung menawarkan kirim ulang.
  const sentAt = pending.sentAt;
  useEffect(() => {
    const remaining = COOLDOWN_SECONDS - Math.floor((Date.now() - sentAt) / 1000);
    if (sentAt && remaining > 0) startCooldown(remaining);
  }, [sentAt, startCooldown]);

  const markVerified = useCallback(() => {
    setPhase('verified');
    callbacks.current.onVerified();
  }, []);

  const lost = useCallback((err: unknown) => {
    if (err instanceof ApiFailure && (err.code === 'invalid_receipt' || err.code === 'not_found')) {
      setPhase('missing');
      callbacks.current.onForget();
      return true;
    }
    return false;
  }, []);

  const check = useCallback(
    async (manual: boolean) => {
      if (manual) {
        setBusy('check');
        setMessage(null);
      }
      try {
        const r = await checkVerification(receipt);
        if (r.verified) {
          markVerified();
          return true;
        }
        if (manual) setMessage({ tone: 'ok', text: 'Email belum terverifikasi. Buka email Anda lalu tekan tombol Verifikasi Email.' });
      } catch (err) {
        if (!lost(err) && manual) setMessage({ tone: 'bad', text: err instanceof ApiFailure ? err.message : 'Pemeriksaan belum berhasil. Coba lagi.' });
      } finally {
        if (manual) setBusy(null);
      }
      return false;
    },
    [receipt, markVerified, lost],
  );

  // Periksa otomatis selama halaman terlihat; berhenti setelah 15 menit (pendaftar masih bisa menekan "Periksa status").
  useEffect(() => {
    if (phase !== 'waiting') return;
    let timer = 0;
    let stopped = false;
    const started = Date.now();
    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === 'visible' && (await check(false))) return;
      if (stopped || Date.now() - started > POLL_GIVE_UP_MS) return;
      timer = window.setTimeout(() => void tick(), POLL_EVERY_MS);
    };
    timer = window.setTimeout(() => void tick(), POLL_FIRST_MS);
    const wake = () => {
      if (document.visibilityState !== 'visible') return;
      window.clearTimeout(timer);
      void tick();
    };
    document.addEventListener('visibilitychange', wake);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [phase, check]);

  async function resend() {
    if (busy || cooldown.left > 0) return;
    setBusy('resend');
    setMessage(null);
    try {
      const r = await resendByReceipt(receipt);
      if (r.status === 'already') {
        markVerified();
        return;
      }
      setSent(true);
      startCooldown(r.retryAfter ?? COOLDOWN_SECONDS);
      onChange({ ...pending, emailSent: true, sentAt: Date.now() });
      setMessage({ tone: 'ok', text: `Email verifikasi dikirim ulang ke ${email}. Cek juga folder Spam atau Promosi.` });
    } catch (err) {
      if (lost(err)) return;
      if (err instanceof ApiFailure) {
        const retry = Number(err.extra.retryAfter);
        if (err.code === 'rate' && retry > 0 && retry <= 600) startCooldown(retry);
        if (err.code === 'email_failed') setSent(false);
        setMessage({ tone: 'bad', text: err.message });
      } else {
        setMessage({ tone: 'bad', text: 'Pengiriman belum berhasil. Coba lagi.' });
      }
    } finally {
      setBusy(null);
    }
  }

  async function submitChange(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const value = newEmail.trim().toLowerCase();
    if (!value) {
      setFieldError('Email wajib diisi');
      return;
    }
    setBusy('change');
    setFieldError('');
    setMessage(null);
    try {
      const r = await changeEmail(receipt, value);
      if (r.status === 'already') {
        markVerified();
        return;
      }
      setSent(r.sent);
      setChanging(false);
      setNewEmail('');
      startCooldown(r.retryAfter ?? COOLDOWN_SECONDS);
      onChange({ ...pending, email: r.email, emailSent: r.sent, sentAt: Date.now() });
      setMessage(
        r.sent
          ? { tone: 'ok', text: `Email diganti. Tautan verifikasi baru dikirim ke ${r.email}.` }
          : { tone: 'bad', text: `Email diganti ke ${r.email}, tetapi pengiriman belum berhasil. Tekan Kirim ulang email.` },
      );
    } catch (err) {
      if (lost(err)) return;
      setFieldError(err instanceof ApiFailure ? err.fieldErrors.email || err.message : 'Penggantian belum berhasil. Coba lagi.');
    } finally {
      setBusy(null);
    }
  }

  if (phase === 'verified') {
    return (
      <div className="verify-panel is-ok" role="status">
        <p>
          <strong>Email terverifikasi.</strong> Pendaftaran Anda kini masuk antrean review panitia. Hasil seleksi akan dikirim ke <span className="vp-email">{email}</span>.
        </p>
      </div>
    );
  }
  if (phase === 'missing') {
    return (
      <div className="verify-panel" role="alert">
        <p>Pendaftaran ini tidak dikenali lagi di server. Hubungi panitia dengan menyebutkan ID pendaftaran Anda.</p>
      </div>
    );
  }

  const webmail = webmailFor(email);
  const tip = changing ? suggestEmail(newEmail) : null;
  return (
    <div className="verify-panel">
      <p>
        {sent ? 'Tautan verifikasi dikirim ke ' : 'Email verifikasi belum berhasil dikirim ke '}
        <span className="vp-email">{email}</span>
        {sent ? '. Buka email tersebut dan tekan Verifikasi Email (berlaku 7 hari). Cek folder Spam atau Promosi bila belum terlihat.' : '. Pendaftaran Anda tetap tersimpan; tekan Kirim ulang email.'}
      </p>
      {sent && <p className="field-hint">Bagian ini otomatis berubah saat email Anda terverifikasi, di perangkat mana pun.</p>}

      <div className="vp-actions">
        {webmail && (
          <a className="button button-sm" href={webmail.url} target="_blank" rel="noopener noreferrer">
            Buka {webmail.name} <span aria-hidden="true">↗</span>
          </a>
        )}
        <button className="button button-sm button-outline" type="button" onClick={() => void resend()} disabled={busy !== null || cooldown.left > 0}>
          {busy === 'resend' ? 'Mengirim…' : cooldown.left > 0 ? `Kirim ulang email (${cooldown.left} dtk)` : 'Kirim ulang email'}
        </button>
      </div>
      <div className="vp-actions">
        <button className="vp-link" type="button" onClick={() => void check(true)} disabled={busy !== null}>
          {busy === 'check' ? 'Memeriksa…' : 'Sudah verifikasi? Periksa status'}
        </button>
        <button className="vp-link" type="button" onClick={() => setChanging((v) => !v)} aria-expanded={changing}>
          Salah alamat email?
        </button>
      </div>

      {changing && (
        <form className="vp-change" onSubmit={(e) => void submitChange(e)} noValidate>
          <div className="field">
            <label htmlFor="vp-new-email">Alamat email yang benar</label>
            <input
              id="vp-new-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              value={newEmail}
              onChange={(e) => {
                setNewEmail(e.target.value);
                setFieldError('');
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={fieldError ? 'vp-new-email-err' : undefined}
            />
            {tip && (
              <span className="field-hint">
                Maksud Anda <strong>{tip}</strong>?{' '}
                <button className="vp-link" type="button" onClick={() => setNewEmail(tip)}>
                  Gunakan
                </button>
              </span>
            )}
            {fieldError && (
              <span className="field-error" id="vp-new-email-err" role="alert">
                {fieldError}
              </span>
            )}
          </div>
          <button className="button button-sm" type="submit" disabled={busy !== null}>
            {busy === 'change' ? 'Menyimpan…' : 'Simpan dan kirim ulang'}
          </button>
        </form>
      )}

      {message && (
        <p className={`vp-msg is-${message.tone}`} role="status">
          {message.text}
        </p>
      )}
    </div>
  );
}
