'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LiveBadge } from '@/components/panitia/LiveBadge';
import { useLive } from '@/components/panitia/useLive';
import { MAX_TOTAL_SCORE, REVIEWER_STATUSES, SCORE_CRITERIA, STATUSES, computeTotal, type Registration, type Role, type SelectionStatus } from '@/lib/registration/types';

interface Draft {
  scoreEssay: number | null;
  scoreLeadership: number | null;
  scoreContribution: number | null;
  status: SelectionStatus;
  notes: string;
}
const toDraft = (r: Registration): Draft => ({ scoreEssay: r.scoreEssay, scoreLeadership: r.scoreLeadership, scoreContribution: r.scoreContribution, status: r.status, notes: r.notes });
const sameDraft = (a: Draft, b: Draft) => a.scoreEssay === b.scoreEssay && a.scoreLeadership === b.scoreLeadership && a.scoreContribution === b.scoreContribution && a.status === b.status && a.notes === b.notes;
const fmtFull = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
};
const isHttp = (u: string) => u.startsWith('http');

export function ReviewClient({ id, role }: { id: string; role: Role }) {
  const router = useRouter();
  const { data, error, updatedAt } = useLive<{ registration: Registration }>(`/api/panitia/registrations/${id}?essay=0`, { intervalMs: 5000 });
  const [essay, setEssay] = useState<{ text: string | null; error: boolean; loading: boolean }>({ text: null, error: false, loading: true });
  const [base, setBase] = useState<Registration | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [remote, setRemote] = useState<Registration | null>(null);
  const [conflict, setConflict] = useState<Registration | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [tab, setTab] = useState<'cv' | 'twibbon'>('cv');
  const [busy, setBusy] = useState('');
  const baseRef = useRef<Registration | null>(null);
  const draftRef = useRef<Draft | null>(null);
  useEffect(() => {
    baseRef.current = base;
    draftRef.current = draft;
  });

  const notify = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 4500);
  }, []);

  const loadEssay = useCallback(async () => {
    try {
      const res = await fetch(`/api/panitia/registrations/${id}`, { cache: 'no-store' });
      if (res.status === 401) return void router.replace('/panitia/login');
      const body = await res.json();
      setEssay({ text: body.essay ?? '', error: Boolean(body.essayError), loading: false });
    } catch {
      setEssay({ text: null, error: true, loading: false });
    }
  }, [id, router]);
  useEffect(() => {
    const t = window.setTimeout(() => void loadEssay(), 0);
    return () => window.clearTimeout(t);
  }, [loadEssay]);

  // Sinkronkan data live: otomatis diterapkan bila belum ada perubahan lokal; bila ada, tampilkan banner.
  useEffect(() => {
    const incoming = data?.registration;
    if (!incoming) return;
    const b = baseRef.current;
    const d = draftRef.current;
    if (!b || !d) {
      setBase(incoming);
      setDraft(toDraft(incoming));
      return;
    }
    if (incoming.updatedAt === b.updatedAt) {
      setRemote(null);
      return;
    }
    if (sameDraft(d, toDraft(b))) {
      setBase(incoming);
      setDraft(toDraft(incoming));
      setRemote(null);
      notify('ok', `Diperbarui ${incoming.reviewedBy ? `oleh ${incoming.reviewedBy}` : 'dari Spreadsheet'}`);
    } else {
      setRemote(incoming);
    }
  }, [data, notify]);

  const dirty = useMemo(() => Boolean(base && draft && !sameDraft(draft, toDraft(base))), [base, draft]);
  const total = draft ? computeTotal(draft.scoreEssay, draft.scoreLeadership, draft.scoreContribution) : null;

  // Peringatan sebelum menutup tab bila ada perubahan belum disimpan.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  async function save(expected: string) {
    if (!draft) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/panitia/registrations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, expectedUpdatedAt: expected }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setBase(body.registration);
        setDraft(toDraft(body.registration));
        setRemote(null);
        setConflict(null);
        notify('ok', 'Tersimpan ke Spreadsheet');
      } else if (res.status === 409 && body.conflict) {
        setConflict(body.registration);
      } else {
        notify('err', body.error || 'Gagal menyimpan');
      }
    } catch {
      notify('err', 'Koneksi terputus. Penilaian belum tersimpan.');
    } finally {
      setSaving(false);
    }
  }

  async function sendEmail(type: 'verification' | 'decision') {
    if (!window.confirm(type === 'verification' ? 'Kirim ulang email verifikasi ke pendaftar?' : 'Kirim email hasil seleksi ke pendaftar? Tindakan ini tidak dapat dibatalkan.')) return;
    setBusy(type);
    try {
      const res = await fetch(`/api/panitia/registrations/${id}/email`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }) });
      const body = await res.json().catch(() => ({}));
      notify(res.ok ? 'ok' : 'err', res.ok ? 'Email terkirim' : body.error || 'Email gagal dikirim');
    } finally {
      setBusy('');
    }
  }

  if (!base || !draft) {
    return (
      <div className="pt-card">
        <p>{error ? `Tidak dapat memuat pendaftar: ${error}` : 'Memuat data pendaftar…'}</p>
        <Link href="/panitia" className="pt-btn">← Kembali ke antrean</Link>
      </div>
    );
  }

  const locked = role !== 'admin' && !REVIEWER_STATUSES.includes(base.status);
  const needsVerify = role !== 'admin' && !base.emailVerified;
  const readOnly = locked || needsVerify;
  const statusOptions = role === 'admin' ? STATUSES : REVIEWER_STATUSES.includes(draft.status) ? REVIEWER_STATUSES : [draft.status, ...REVIEWER_STATUSES];
  const wa = `https://wa.me/${base.whatsapp.replace(/\D/g, '')}`;
  const ig = `https://instagram.com/${base.instagram.replace(/^@/, '')}`;

  return (
    <>
      <div className="pt-head">
        <div>
          <Link href="/panitia" className="pt-back">← Antrean</Link>
          <h1>{base.fullName}</h1>
          <p>{base.id} · mendaftar {fmtFull(base.createdAt)}</p>
        </div>
        <div className="pt-head-actions">
          <LiveBadge updatedAt={updatedAt} error={error} />
          <span className={`pt-badge s-${base.status.toLowerCase().replace(/\s+/g, '-')}`}>{base.status}</span>
        </div>
      </div>

      {remote && (
        <div className="pt-banner" role="alert">
          <strong>Data ini diubah {remote.reviewedBy ? `oleh ${remote.reviewedBy}` : 'dari Spreadsheet'}</strong> pada {fmtFull(remote.updatedAt)} saat Anda sedang mengedit.
          <span>
            <button className="pt-btn" onClick={() => { setBase(remote); setDraft(toDraft(remote)); setRemote(null); }}>Muat versi terbaru</button>
          </span>
        </div>
      )}
      {conflict && (
        <div className="pt-banner is-error" role="alert">
          <strong>Konflik penyimpanan.</strong> {conflict.reviewedBy || 'Pengguna lain'} baru saja menyimpan perubahan ({fmtFull(conflict.updatedAt)}). Status sekarang: {conflict.status}, skor {conflict.totalScore ?? '—'}.
          <span>
            <button className="pt-btn" onClick={() => { setBase(conflict); setDraft(toDraft(conflict)); setConflict(null); setRemote(null); }}>Pakai data terbaru</button>
            <button className="pt-btn pt-btn-danger" onClick={() => save(conflict.updatedAt)} disabled={saving}>Timpa dengan perubahan saya</button>
          </span>
        </div>
      )}

      <div className="pt-review">
        <div className="pt-col">
          <section className="pt-card">
            <h2>Data Pendaftar</h2>
            <dl className="pt-dl">
              <div><dt>Email</dt><dd>{base.email} <span className={`pt-dot ${base.emailVerified ? 'ok' : 'wait'}`}>{base.emailVerified ? 'Terverifikasi' : 'Belum terverifikasi'}</span></dd></div>
              <div><dt>WhatsApp</dt><dd><a href={wa} target="_blank" rel="noopener noreferrer">+{base.whatsapp}</a></dd></div>
              <div><dt>Instagram</dt><dd><a href={ig} target="_blank" rel="noopener noreferrer">{base.instagram}</a></dd></div>
              <div><dt>Sekolah</dt><dd>{base.schoolName} · Kelas {base.grade}</dd></div>
              <div><dt>Lokasi</dt><dd>{base.city}, {base.province}</dd></div>
              <div><dt>Wilayah Get To Know</dt><dd>{base.region || '—'}</dd></div>
              <div><dt>Organisasi</dt><dd>{base.orgName} — {base.orgPosition} ({base.orgTerm})</dd></div>
              <div><dt>Status email verifikasi</dt><dd>{base.emailStatus || '—'}</dd></div>
            </dl>
            {role === 'admin' && !base.emailVerified && (
              <button className="pt-btn" onClick={() => sendEmail('verification')} disabled={busy === 'verification'}>Kirim ulang email verifikasi</button>
            )}
          </section>

          <section className="pt-card">
            <div className="pt-card-head">
              <h2>Esai Motivasi</h2>
              {isHttp(base.essayUrl) && <a className="pt-link" href={base.essayUrl} target="_blank" rel="noopener noreferrer">Buka di Google Docs ↗</a>}
            </div>
            {essay.loading && <p className="pt-muted">Memuat esai…</p>}
            {!essay.loading && essay.error && (
              <p className="pt-muted">Esai tidak dapat dimuat dari Google Docs. <button className="pt-link" onClick={() => { setEssay({ text: null, error: false, loading: true }); void loadEssay(); }}>Coba lagi</button></p>
            )}
            {!essay.loading && !essay.error && <article className="pt-essay">{(essay.text || '').split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</article>}
          </section>

          <section className="pt-card">
            <div className="pt-card-head">
              <h2>Berkas</h2>
              <div className="pt-tabs" role="tablist">
                <button role="tab" aria-selected={tab === 'cv'} onClick={() => setTab('cv')}>CV</button>
                <button role="tab" aria-selected={tab === 'twibbon'} onClick={() => setTab('twibbon')}>Twibbon</button>
              </div>
            </div>
            {(tab === 'cv' ? base.cvUrl : base.twibbonUrl) ? (
              <>
                {tab === 'cv' ? (
                  <iframe className="pt-viewer" title={`CV ${base.fullName}`} src={`/api/panitia/files/${base.id}?kind=cv`} />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="pt-image" alt={`Bukti twibbon ${base.fullName}`} src={`/api/panitia/files/${base.id}?kind=twibbon`} />
                )}
                <div className="pt-file-links">
                  <a className="pt-link" href={`/api/panitia/files/${base.id}?kind=${tab}`} target="_blank" rel="noopener noreferrer">Buka di tab baru ↗</a>
                  {isHttp(base.folderUrl) && <a className="pt-link" href={base.folderUrl} target="_blank" rel="noopener noreferrer">Folder Google Drive ↗</a>}
                </div>
              </>
            ) : (
              <p className="pt-muted">Berkas tidak tersedia.</p>
            )}
          </section>
        </div>

        <aside className="pt-col pt-sticky">
          <form className="pt-card" onSubmit={(e) => { e.preventDefault(); void save(base.updatedAt); }}>
            <h2>Penilaian</h2>
            {locked && <p className="pt-note">Pendaftar ini sudah diputuskan. Hanya admin yang dapat mengubahnya.</p>}
            {needsVerify && <p className="pt-note">Email pendaftar belum terverifikasi, penilaian belum dapat dibuka.</p>}
            {SCORE_CRITERIA.map((c) => (
              <fieldset className="pt-score" key={c.key} disabled={readOnly}>
                <legend>{c.label}</legend>
                <small>{c.hint}</small>
                <div className="pt-score-row" role="radiogroup" aria-label={c.label}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      role="radio"
                      aria-checked={draft[c.key] === n}
                      className={draft[c.key] === n ? 'is-on' : ''}
                      onClick={() => setDraft({ ...draft, [c.key]: draft[c.key] === n ? null : n })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </fieldset>
            ))}
            <div className="pt-total">
              <span>Total skor</span>
              <strong>{total ?? '—'}<small> / {MAX_TOTAL_SCORE}</small></strong>
            </div>
            <label className="pt-field">
              <span>Status seleksi</span>
              <select value={draft.status} disabled={readOnly} onChange={(e) => setDraft({ ...draft, status: e.target.value as SelectionStatus })}>
                {statusOptions.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="pt-field">
              <span>Catatan reviewer</span>
              <textarea rows={5} maxLength={4000} value={draft.notes} disabled={readOnly} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder="Catatan ini tersimpan di Sheet dan dilampirkan ke dokumen esai." />
            </label>
            <button className="pt-btn pt-btn-primary" type="submit" disabled={!dirty || saving || readOnly}>
              {saving ? 'Menyimpan…' : dirty ? 'Simpan ke Spreadsheet' : 'Tidak ada perubahan'}
            </button>
            {base.reviewedBy && <p className="pt-muted pt-small">Terakhir oleh {base.reviewedBy} · {fmtFull(base.updatedAt)}</p>}
            {role === 'admin' && ['Lolos', 'Cadangan', 'Tidak Lolos'].includes(base.status) && !dirty && (
              <button type="button" className="pt-btn" onClick={() => sendEmail('decision')} disabled={busy === 'decision'}>
                {base.decisionEmailSentAt ? `Email hasil terkirim ${fmtFull(base.decisionEmailSentAt)} — kirim lagi` : 'Kirim email hasil seleksi'}
              </button>
            )}
          </form>
        </aside>
      </div>

      {toast && <div className={`pt-toast ${toast.kind === 'err' ? 'is-error' : ''}`} role="status">{toast.text}</div>}
    </>
  );
}
