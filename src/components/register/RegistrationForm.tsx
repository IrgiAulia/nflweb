'use client';

import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { compressImage } from '@/components/register/image';
import { SuccessDialog } from '@/components/register/SuccessDialog';
import { ApiFailure, registerApplicant } from '@/lib/client/api';
import { clearPending, loadPending, savePending, type PendingVerification } from '@/lib/client/pending-verification';
import { loadRecaptcha, recaptchaToken } from '@/lib/client/recaptcha';
import { suggestEmail } from '@/lib/registration/email';
import { COMPRESSIBLE_KINDS, FILE_KINDS, FILE_RULES, formatBytes, type FileKind } from '@/lib/registration/files';
import { GRADES, POSITIONS, registrationSchema, type FieldErrors } from '@/lib/registration/schema';
import { PROVINCES } from '@/lib/regions';
import { paymentInfo } from '@/content/site';

const DRAFT_KEY = 'nfl-2026-draft-v1';
const TEXT_FIELDS = ['fullName', 'email', 'whatsapp', 'instagram', 'schoolName', 'city', 'province', 'grade', 'orgName', 'orgPosition', 'orgTerm', 'videoUrl'] as const;
type TextField = (typeof TEXT_FIELDS)[number];
type Values = Record<TextField, string>;
const EMPTY: Values = { fullName: '', email: '', whatsapp: '', instagram: '', schoolName: '', city: '', province: '', grade: '', orgName: '', orgPosition: '', orgTerm: '', videoUrl: '' };

/** Teks tampilan tiap berkas di formulir (aturan tipe/ukuran ada di FILE_RULES). */
const FILE_UI: Record<FileKind, { title: string; note: string; empty: string }> = {
  essay: { title: 'Motivation letter (PDF)', note: 'motivasi mengikuti NFL dan kontribusi nyata yang akan dibawa setelahnya (450–800 kata)', empty: 'Format PDF' },
  innovation: { title: 'Esai inovasi (PDF)', note: '1000–1500 kata', empty: 'Format PDF' },
  cv: { title: 'CV (PDF)', note: '', empty: 'Format PDF' },
  twibbon: { title: 'Bukti twibbon (tangkapan layar unggahan Instagram)', note: '', empty: 'Format JPG, PNG, atau WebP — otomatis dikecilkan bila terlalu besar' },
  payment: { title: 'Bukti pembayaran (tangkapan layar atau PDF bukti transfer)', note: '', empty: 'Format JPG, PNG, WebP, atau PDF — gambar otomatis dikecilkan bila terlalu besar' },
};

function FieldError({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return (
    <span className="field-error" id={`${name}-err`} role="alert">
      {message}
    </span>
  );
}

/** File → base64 polos (tanpa awalan data:), dikirim ke Apps Script dalam JSON. */
function toBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(new Error('Berkas tidak dapat dibaca'));
    r.readAsDataURL(file);
  });
}

export function RegistrationForm({ whatsappGroupUrl }: { whatsappGroupUrl: string }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [consent, setConsent] = useState(false);
  const [files, setFiles] = useState<Partial<Record<FileKind, File>>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  // Pendaftaran yang emailnya belum terverifikasi (tersimpan di browser agar status tetap bisa dibuka setelah dialog ditutup).
  const [pending, setPending] = useState<PendingVerification | null>(null);
  const [showStatus, setShowStatus] = useState(false);
  // Selesai: email terverifikasi atau pendaftaran tak dikenal lagi di server (tidak perlu pengingat).
  const [settled, setSettled] = useState(false);
  const [groupUrl, setGroupUrl] = useState(whatsappGroupUrl);
  const [emailTip, setEmailTip] = useState<string | null>(null);
  const emailWarned = useRef(false);
  const [copied, setCopied] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const startedAt = useRef<number>(0);
  const formRef = useRef<HTMLFormElement>(null);

  // Pulihkan draf teks (bukan berkas) agar isian tidak hilang bila tab tertutup.
  useEffect(() => {
    startedAt.current = Date.now();
    loadRecaptcha().catch(() => undefined); // dimuat lebih awal agar token cepat tersedia; gagal dimuat ditangani saat kirim
    // Dipanggil setelah mount (bukan saat render) agar HTML server & klien tetap sama — tidak ada hydration mismatch.
    const t = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<Values>;
          setValues((v) => ({ ...v, ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, typeof saved[k] === 'string' ? saved[k] : v[k]])) }));
          if (saved.fullName || saved.videoUrl) setDraftRestored(true);
        }
      } catch {
        /* penyimpanan tidak tersedia */
      }
      setPending(loadPending());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        if (Object.values(values).some(Boolean)) localStorage.setItem(DRAFT_KEY, JSON.stringify(values));
      } catch {
        /* abaikan */
      }
    }, 600);
    return () => window.clearTimeout(t);
  }, [values]);

  const set = (k: TextField) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
    if (k === 'email') {
      setEmailTip(null);
      emailWarned.current = false;
    }
  };

  function applySuggestedEmail(tip: string) {
    setValues((v) => ({ ...v, email: tip }));
    setEmailTip(null);
  }

  async function pickFile(kind: FileKind, file: File | undefined) {
    if (!file) return;
    const rule = FILE_RULES[kind];
    let next = file;
    if (COMPRESSIBLE_KINDS.includes(kind)) next = await compressImage(file, rule.maxBytes);
    let message: string | undefined;
    if (!rule.mimes.includes(next.type)) message = rule.typeMessage;
    else if (next.size > rule.maxBytes) message = `${rule.label} melebihi ${(rule.maxBytes / 1024 / 1024).toFixed(1)} MB (${formatBytes(next.size)})`;
    setErrors((er) => ({ ...er, [kind]: message }));
    setFiles((f) => ({ ...f, [kind]: message ? undefined : next }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;

    const parsed = registrationSchema.safeParse({ ...values, consent });
    const next: FieldErrors = {};
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error).fieldErrors as Record<string, string[] | undefined>;
      for (const [k, v] of Object.entries(flat)) if (v?.[0]) next[k as keyof FieldErrors] = v[0];
    }
    FILE_KINDS.forEach((k) => {
      if (!files[k]) next[k] = `${FILE_RULES[k].label} wajib diunggah`;
    });
    if (Object.keys(next).length) {
      setErrors(next);
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? formRef.current?.querySelector<HTMLElement>('.form-alert');
      requestAnimationFrame(() => (formRef.current?.querySelector<HTMLElement>(`[name="${Object.keys(next)[0]}"]`) ?? first)?.focus());
      return;
    }

    // Dugaan salah ketik domain (mis. gmial.com): berhenti sekali agar pendaftar memeriksa, kirim kedua tidak diblokir.
    const tip = suggestEmail(values.email);
    if (tip && !emailWarned.current) {
      emailWarned.current = true;
      setEmailTip(tip);
      formRef.current?.querySelector<HTMLElement>('[name="email"]')?.focus();
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      const [encoded, token] = await Promise.all([Promise.all(FILE_KINDS.map(async (kind) => ({ kind, base64: await toBase64(files[kind]!) }))), recaptchaToken('register')]);
      const data = await registerApplicant({
        ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, values[k]])),
        consent: true,
        website: (formRef.current?.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '', // honeypot: diisi bot, tidak terlihat manusia
        startedAt: startedAt.current,
        recaptchaToken: token,
        files: encoded,
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* abaikan */
      }
      const next: PendingVerification = { id: data.id, email: values.email.trim().toLowerCase(), receipt: data.receipt ?? '', emailSent: Boolean(data.emailSent), sentAt: data.emailSent ? Date.now() : 0 };
      if (next.receipt) savePending(next);
      setPending(next);
      setSettled(false);
      setGroupUrl(data.whatsappGroupUrl || whatsappGroupUrl);
      setShowStatus(true);
      setEmailTip(null);
      emailWarned.current = false;
      setValues(EMPTY);
      setFiles({});
      setConsent(false);
      formRef.current?.reset();
    } catch (e) {
      if (e instanceof ApiFailure) {
        setErrors({ ...(e.fieldErrors as FieldErrors), form: e.message });
        formRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else {
        setErrors({ form: 'Pendaftaran belum terkirim (verifikasi keamanan atau pembacaan berkas gagal). Muat ulang halaman lalu coba lagi — isian teks Anda tersimpan.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function copyAccount() {
    try {
      await navigator.clipboard.writeText(paymentInfo.accountNumber);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard tidak tersedia (mis. konteks tak aman): nomor tetap tampil dan bisa disalin manual.
    }
  }

  const changePending = (next: PendingVerification) => {
    setPending(next);
    savePending(next);
  };
  const closeStatus = () => {
    setShowStatus(false);
    if (settled) {
      setPending(null);
      setSettled(false);
    }
  };

  const err = (k: keyof FieldErrors) => errors[k];
  const fieldProps = (k: TextField) => ({ id: k, name: k, value: values[k], onChange: set(k), 'aria-invalid': err(k) ? true : undefined, 'aria-describedby': err(k) ? `${k}-err` : undefined });

  const renderFile = (kind: FileKind) => {
    const rule = FILE_RULES[kind];
    const ui = FILE_UI[kind];
    const file = files[kind];
    return (
      <div className="field full" key={kind}>
        <span className="label" id={`${kind}-label`}>
          {ui.title}{' '}
          <small>
            — {ui.note ? `${ui.note} · ` : ''}maks. {(rule.maxBytes / 1024 / 1024).toFixed(1)} MB
          </small>
        </span>
        <label className="file-drop" style={{ position: 'relative' }}>
          <input type="file" name={kind} accept={rule.accept} aria-labelledby={`${kind}-label`} aria-invalid={err(kind) ? true : undefined} onChange={(e) => void pickFile(kind, e.target.files?.[0])} />
          <span className="file-icon" aria-hidden="true">
            {file ? '✓' : '↑'}
          </span>
          <span className="file-text">
            <strong>{file ? file.name : 'Pilih berkas'}</strong>
            {file ? formatBytes(file.size) : ui.empty}
          </span>
        </label>
        <FieldError name={kind} message={errors[kind]} />
      </div>
    );
  };

  return (
    <>
      <form className="form-card" ref={formRef} onSubmit={onSubmit} noValidate aria-label="Formulir pendaftaran NFL 2026">
        {errors.form && (
          <p className="form-alert" role="alert">
            {errors.form}
          </p>
        )}
        {draftRestored && (
          <p className="draft-note" style={{ marginBottom: 16 }}>
            Draf isian sebelumnya dipulihkan. Berkas perlu dipilih ulang.
          </p>
        )}
        {pending && pending.receipt && !settled && !showStatus && (
          <p className="pending-note" role="status">
            Pendaftaran <strong>{pending.id}</strong> menunggu verifikasi email.{' '}
            <button className="vp-link" type="button" onClick={() => setShowStatus(true)}>
              Buka status verifikasi
            </button>
          </p>
        )}

        <fieldset className="form-fieldset">
          <legend>
            <span>01</span> Data Diri
          </legend>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="fullName">Nama lengkap</label>
              <input type="text" autoComplete="name" {...fieldProps('fullName')} />
              <FieldError name="fullName" message={errors.fullName} />
            </div>
            <div className="field">
              <label htmlFor="email">Email aktif</label>
              <input type="email" autoComplete="email" inputMode="email" autoCapitalize="none" onBlur={() => setEmailTip(suggestEmail(values.email))} {...fieldProps('email')} />
              <span className="field-hint">Tautan verifikasi dikirim ke alamat ini.</span>
              {emailTip && (
                <span className="field-hint email-tip" role="status">
                  Maksud Anda <strong>{emailTip}</strong>?{' '}
                  <button className="vp-link" type="button" onClick={() => applySuggestedEmail(emailTip)}>
                    Gunakan
                  </button>
                </span>
              )}
              <FieldError name="email" message={errors.email} />
            </div>
            <div className="field">
              <label htmlFor="whatsapp">Nomor WhatsApp</label>
              <input type="tel" autoComplete="tel" inputMode="tel" placeholder="0812xxxxxxxx" {...fieldProps('whatsapp')} />
              <FieldError name="whatsapp" message={errors.whatsapp} />
            </div>
            <div className="field full">
              <label htmlFor="instagram">Akun Instagram</label>
              <input type="text" placeholder="@username" autoCapitalize="none" {...fieldProps('instagram')} />
              <FieldError name="instagram" message={errors.instagram} />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>02</span> Sekolah
          </legend>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="schoolName">Nama sekolah</label>
              <input type="text" {...fieldProps('schoolName')} />
              <FieldError name="schoolName" message={errors.schoolName} />
            </div>
            <div className="field">
              <label htmlFor="province">Provinsi</label>
              <select {...fieldProps('province')}>
                <option value="">Pilih provinsi</option>
                {PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <FieldError name="province" message={errors.province} />
            </div>
            <div className="field">
              <label htmlFor="city">Kota/kabupaten</label>
              <input type="text" {...fieldProps('city')} />
              <FieldError name="city" message={errors.city} />
            </div>
            <div className="field">
              <label htmlFor="grade">Kelas</label>
              <select {...fieldProps('grade')}>
                <option value="">Pilih kelas</option>
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    Kelas {g}
                  </option>
                ))}
              </select>
              <FieldError name="grade" message={errors.grade} />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>03</span> Organisasi
          </legend>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="orgName">
                Nama organisasi <small>(OSIS, MPK, Pramuka, PMR, dll.)</small>
              </label>
              <input type="text" {...fieldProps('orgName')} />
              <FieldError name="orgName" message={errors.orgName} />
            </div>
            <div className="field">
              <label htmlFor="orgPosition">Jabatan</label>
              <select {...fieldProps('orgPosition')}>
                <option value="">Pilih jabatan</option>
                {POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <FieldError name="orgPosition" message={errors.orgPosition} />
            </div>
            <div className="field">
              <label htmlFor="orgTerm">Masa jabatan</label>
              <input type="text" placeholder="mis. 2025/2026" {...fieldProps('orgTerm')} />
              <FieldError name="orgTerm" message={errors.orgTerm} />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>04</span> Berkas &amp; Video
          </legend>
          <div className="form-grid">
            {(['essay', 'innovation', 'cv'] as FileKind[]).map((kind) => renderFile(kind))}
            <div className="field full">
              <label htmlFor="videoUrl">
                Tautan video <small>— unggah video ke Google Drive lalu tempel tautannya</small>
              </label>
              <input type="text" inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="https://drive.google.com/file/d/…" {...fieldProps('videoUrl')} />
              <span className="field-hint">Atur akses video ke &ldquo;Siapa saja yang memiliki link&rdquo; agar panitia dapat membukanya.</span>
              <FieldError name="videoUrl" message={errors.videoUrl} />
            </div>
            {renderFile('twibbon')}
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>05</span> Pembayaran
          </legend>
          <div className="form-grid">
            <div className="field full">
              <div className="pay-box" role="group" aria-label="Rekening pembayaran pendaftaran">
                <p className="pay-title">
                  <span aria-hidden="true">🏦</span> Transfer ke:
                </p>
                <dl className="pay-detail">
                  <div>
                    <dt>Biaya</dt>
                    <dd>
                      <strong className="pay-fee">{paymentInfo.fee}</strong>
                    </dd>
                  </div>
                  <div>
                    <dt>Bank</dt>
                    <dd>{paymentInfo.bank}</dd>
                  </div>
                  <div>
                    <dt>No. Rek</dt>
                    <dd>
                      <span className="pay-number">{paymentInfo.accountNumber}</span>
                      <button type="button" className="pay-copy" onClick={() => void copyAccount()}>
                        {copied ? 'Tersalin' : 'Salin'}
                      </button>
                    </dd>
                  </div>
                  <div>
                    <dt>a.n.</dt>
                    <dd>{paymentInfo.accountName}</dd>
                  </div>
                </dl>
                <p className="pay-note">Untuk pembayaran pendaftaran. Unggah bukti transfer di bawah.</p>
              </div>
            </div>
            {renderFile('payment')}
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>06</span> Persetujuan
          </legend>
          <label className="consent">
            <input type="checkbox" name="consent" checked={consent} onChange={(e) => { setConsent(e.target.checked); setErrors((er) => ({ ...er, consent: undefined })); }} aria-invalid={err('consent') ? true : undefined} />
            <span>
              Saya menyatakan data yang saya isi benar dan menyetujui panitia NFL 2026 memproses data pribadi serta berkas saya untuk keperluan seleksi dan komunikasi program.
            </span>
          </label>
          <FieldError name="consent" message={errors.consent} />
        </fieldset>

        {/* Honeypot: tidak terlihat oleh manusia */}
        <div className="hp-field" aria-hidden="true">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="form-actions">
          <button className="button" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner" aria-hidden="true" /> Mengirim…
              </>
            ) : (
              <>
                Kirim Pendaftaran <span aria-hidden="true">↗</span>
              </>
            )}
          </button>
          <span className="draft-note">Isian teks tersimpan otomatis di perangkat ini sampai terkirim.</span>
        </div>
      </form>

      {showStatus && pending && (
        <SuccessDialog
          pending={pending}
          whatsappGroupUrl={groupUrl}
          onChange={changePending}
          onVerified={() => {
            clearPending();
            setSettled(true);
          }}
          onForget={() => {
            clearPending();
            setSettled(true);
          }}
          onClose={closeStatus}
        />
      )}
    </>
  );
}
