'use client';

import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { compressImage } from '@/components/register/image';
import { SuccessDialog } from '@/components/register/SuccessDialog';
import { ApiFailure, registerApplicant } from '@/lib/client/api';
import { COMPRESSIBLE_KINDS, FILE_KINDS, FILE_RULES, formatBytes, type FileKind } from '@/lib/registration/files';
import { GRADES, registrationSchema, type FieldErrors } from '@/lib/registration/schema';
import { paymentInfo } from '@/content/site';

const DRAFT_KEY = 'nfl-2026-draft-v2';
const TEXT_FIELDS = ['fullName', 'email', 'whatsapp', 'grade', 'schoolName', 'orgName', 'orgPosition', 'videoUrl', 'folderUrl', 'jacketSize'] as const;
type TextField = (typeof TEXT_FIELDS)[number];
type Values = Record<TextField, string>;
const EMPTY: Values = { fullName: '', email: '', whatsapp: '', grade: '', schoolName: '', orgName: '', orgPosition: '', videoUrl: '', folderUrl: '', jacketSize: '' };
type FormErrorKey = keyof FieldErrors | TextField;
type LocalFieldErrors = FieldErrors & Partial<Record<TextField, string>>;

// Ukuran dan angka mengikuti size chart jaket yang diberikan panitia.
const JACKET_SIZES = [
  { value: 'S', width: 49, length: 70, sleeve: 64 },
  { value: 'M', width: 52, length: 72, sleeve: 66 },
  { value: 'L', width: 56, length: 74, sleeve: 68 },
  { value: 'XL', width: 60, length: 76, sleeve: 70 },
  { value: 'XXL', width: 63, length: 78, sleeve: 72 },
  { value: 'XXXL', width: 66, length: 78, sleeve: 72 },
] as const;

/** Teks tampilan tiap berkas di formulir (aturan tipe/ukuran ada di FILE_RULES); judul dan urutan mengikuti Google Form pendaftaran. */
const IMAGE_EMPTY = 'Format JPG, PNG, atau WebP — otomatis dikecilkan bila terlalu besar';
const FILE_UI: Record<FileKind, { title: string; note: string; empty: string }> = {
  essay: { title: 'Pengumpulan Esai (PDF)', note: '', empty: 'Format PDF' },
  cv: { title: 'Curriculum Vitae (PDF)', note: '', empty: 'Format PDF' },
  motivation: { title: 'Motivation Letter (PDF)', note: '', empty: 'Format PDF' },
  twibbon: { title: 'Bukti upload twibbon NFL di Instagram', note: 'tangkapan layar', empty: IMAGE_EMPTY },
  followIg: { title: 'Bukti follow Instagram NFL (@nfl.ugm)', note: 'tangkapan layar', empty: IMAGE_EMPTY },
  followTiktok: { title: 'Bukti follow TikTok NFL (@nfl.ugm)', note: 'tangkapan layar', empty: IMAGE_EMPTY },
  repost: { title: 'Bukti repost poster NFL', note: 'tangkapan layar', empty: IMAGE_EMPTY },
  payment: { title: 'Bukti pembayaran biaya pendaftaran', note: 'tangkapan layar atau PDF bukti transfer', empty: 'Format JPG, PNG, WebP, atau PDF — gambar otomatis dikecilkan bila terlalu besar' },
};

interface SuccessData {
  id: string;
  email: string;
  whatsappGroupUrl: string;
}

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
  const [errors, setErrors] = useState<LocalFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<SuccessData | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftRestored, setDraftRestored] = useState(false);
  const startedAt = useRef<number>(0);
  const formRef = useRef<HTMLFormElement>(null);

  // Pulihkan draf teks (bukan berkas) agar isian tidak hilang bila tab tertutup.
  useEffect(() => {
    startedAt.current = Date.now();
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
  };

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
    const next: LocalFieldErrors = {};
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

    setSubmitting(true);
    setErrors({});
    try {
      const encoded = await Promise.all(FILE_KINDS.map(async (kind) => ({ kind, base64: await toBase64(files[kind]!) })));
      const data = await registerApplicant({
        ...Object.fromEntries(TEXT_FIELDS.map((k) => [k, values[k]])),
        consent: true,
        website: (formRef.current?.elements.namedItem('website') as HTMLInputElement | null)?.value ?? '', // honeypot: diisi bot, tidak terlihat manusia
        startedAt: startedAt.current,
        files: encoded,
      });
      try {
        localStorage.removeItem(DRAFT_KEY);
      } catch {
        /* abaikan */
      }
      setSuccess({ id: data.id, email: values.email.trim().toLowerCase(), whatsappGroupUrl: data.whatsappGroupUrl || whatsappGroupUrl });
      setValues(EMPTY);
      setFiles({});
      setConsent(false);
      formRef.current?.reset();
    } catch (e) {
      if (e instanceof ApiFailure) {
        setErrors({ ...(e.fieldErrors as FieldErrors), form: e.message });
        formRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      } else {
        setErrors({ form: 'Pendaftaran belum terkirim (pembacaan berkas atau koneksi gagal). Muat ulang halaman lalu coba lagi — isian teks Anda tersimpan.' });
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

  const err = (k: FormErrorKey) => errors[k];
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

        <fieldset className="form-fieldset">
          <legend>
            <span>01</span> Identitas
          </legend>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="fullName">
                Nama lengkap <small>— contoh: Gilang Satya Al-Fayyadh</small>
              </label>
              <input type="text" autoComplete="name" {...fieldProps('fullName')} />
              <FieldError name="fullName" message={errors.fullName} />
            </div>
            <div className="field">
              <label htmlFor="email">Email aktif</label>
              <input type="email" autoComplete="email" inputMode="email" {...fieldProps('email')} />
              <FieldError name="email" message={errors.email} />
            </div>
            <div className="field">
              <label htmlFor="whatsapp">Nomor WhatsApp</label>
              <input type="tel" autoComplete="tel" inputMode="tel" placeholder="0823xxxxxxxx" {...fieldProps('whatsapp')} />
              <FieldError name="whatsapp" message={errors.whatsapp} />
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
            <div className="field">
              <label htmlFor="schoolName">
                Asal sekolah <small>— contoh: SMA Negeri 1 Mataram</small>
              </label>
              <input type="text" {...fieldProps('schoolName')} />
              <FieldError name="schoolName" message={errors.schoolName} />
            </div>
            <div className="field">
              <label htmlFor="orgName">
                Nama organisasi <small>— contoh: Organisasi Siswa Intra Sekolah (OSIS)</small>
              </label>
              <input type="text" {...fieldProps('orgName')} />
              <FieldError name="orgName" message={errors.orgName} />
            </div>
            <div className="field">
              <label htmlFor="orgPosition">
                Jabatan di organisasi tersebut <small>— contoh: Ketua Umum</small>
              </label>
              <input type="text" {...fieldProps('orgPosition')} />
              <FieldError name="orgPosition" message={errors.orgPosition} />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>02</span> Pemberkasan
          </legend>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="videoUrl">
                Tautan postingan video TikTok <small>— tempel tautan (link) postingan video Anda</small>
              </label>
              <input type="text" inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="https://" {...fieldProps('videoUrl')} />
              <FieldError name="videoUrl" message={errors.videoUrl} />
            </div>
            {renderFile('essay')}
            <div className="field full">
              <label htmlFor="folderUrl">
                Tautan Google Drive pemberkasan <small>— foto 3x4, surat rekomendasi, dan surat mandat. Pastikan aksesnya sudah terbuka untuk semua orang.</small>
              </label>
              <input type="text" inputMode="url" autoCapitalize="none" autoComplete="off" placeholder="https://drive.google.com/…" {...fieldProps('folderUrl')} />
              <FieldError name="folderUrl" message={errors.folderUrl} />
            </div>
            {renderFile('cv')}
            {renderFile('motivation')}
            {renderFile('twibbon')}
            {renderFile('followIg')}
            {renderFile('followTiktok')}
            {renderFile('repost')}
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>03</span> Pembayaran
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
            <span>04</span> Ukuran Jaket <small>(opsional)</small>
          </legend>
          <div className="form-grid">
            <div className="field full">
              <p className="label" id="jacket-size-label">Pilih ukuran jaket</p>
              <figure style={{ margin: '8px auto 16px', width: '100%', maxWidth: 440 }}>
                <img
                  src="/images/size-chart-jacket.png"
                  alt="Tabel ukuran jaket: ukuran S sampai XXXL, dengan informasi lebar, panjang, dan panjang lengan."
                  loading="lazy"
                  style={{ display: 'block', width: '100%', height: 'auto', borderRadius: 12 }}
                />
                <figcaption className="field-hint" style={{ textAlign: 'center', marginTop: 8 }}>
                  Panduan ukuran jaket dari panitia.
                </figcaption>
              </figure>

              <span className="field-hint" id="jacket-size-hint" style={{ marginBottom: 12 }}>
                Opsional: jaket diberikan untuk peserta yang lolos nanti. Klik salah satu ukuran. Angka lebar, panjang, dan panjang lengan di bawah mengikuti size chart.
              </span>
              <div
                role="radiogroup"
                aria-labelledby="jacket-size-label"
                aria-describedby="jacket-size-hint"
                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}
              >
                {JACKET_SIZES.map((size, index) => {
                  const selected = values.jacketSize === size.value;
                  return (
                    <label
                      key={size.value}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        minWidth: 0,
                        padding: '12px 14px',
                        border: `1px solid ${selected ? '#075b43' : '#dfd8c8'}`,
                        borderRadius: 12,
                        background: selected ? '#e5efe8' : '#fffdf7',
                        cursor: 'pointer',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <input
                          type="radio"
                          name="jacketSize"
                          value={size.value}
                          checked={selected}
                          onChange={() => setValues((current) => ({ ...current, jacketSize: size.value }))}
                          style={{ accentColor: '#075b43' }}
                        />
                        <strong style={{ fontSize: 17 }}>{size.value}</strong>
                      </span>
                      <small style={{ paddingLeft: 25, lineHeight: 1.5, color: '#66766d' }}>
                        Lebar {size.width} · Panjang {size.length} · Lengan {size.sleeve}
                      </small>
                    </label>
                  );
                })}
              </div>
              {values.jacketSize && (
                <button type="button" className="pay-copy" style={{ marginTop: 10 }} onClick={() => setValues((current) => ({ ...current, jacketSize: '' }))}>
                  Kosongkan pilihan
                </button>
              )}
              <FieldError name="jacketSize" message={errors.jacketSize} />
            </div>
          </div>
        </fieldset>

        <fieldset className="form-fieldset">
          <legend>
            <span>05</span> Persetujuan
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

      {success && <SuccessDialog data={success} onClose={() => setSuccess(null)} />}
    </>
  );
}
