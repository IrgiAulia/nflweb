'use client';

import { fmtFull, type Draft } from '@/components/panitia/review-model';
import { FINAL_STATUSES, MAX_TOTAL_SCORE, SCORE_CRITERIA, SCORE_VALUES, STATUSES, computeTotal, type Registration, type SelectionStatus } from '@/lib/registration/types';

interface Props {
  /** Versi terbaru pendaftar yang sedang tampil. */
  reg: Registration;
  /** Versi (updatedAt) yang menjadi dasar draf; dikirim ke server untuk mendeteksi konflik. */
  expectedUpdatedAt: string;
  draft: Draft;
  dirty: boolean;
  saving: boolean;
  /** Versi baru dari rekan/Spreadsheet saat draf ini sedang diedit. */
  remote: Registration | null;
  /** Penyimpanan ditolak karena versi dasar sudah basi. */
  conflict: Registration | null;
  busy: string;
  onChange: (patch: Partial<Draft>) => void;
  onSave: (expectedUpdatedAt: string) => void;
  onUseRemote: (latest: Registration) => void;
  onSendDecision: () => void;
}

/** Panel kanan: penilaian skor 1–10 per kriteria, status seleksi, catatan, dan tombol simpan yang selalu terlihat. */
export function ScorePanel({ reg, expectedUpdatedAt, draft, dirty, saving, remote, conflict, busy, onChange, onSave, onUseRemote, onSendDecision }: Props) {
  const total = computeTotal(draft.scoreEssay, draft.scoreLeadership, draft.scoreContribution);

  return (
    <form className="pt-score-form" onSubmit={(e) => { e.preventDefault(); onSave(expectedUpdatedAt); }}>
      <div className="pt-score-scroll">
        <h2>Penilaian</h2>

        {remote && (
          <div className="pt-banner" role="alert">
            <strong>Data ini diubah {remote.reviewedBy ? `oleh ${remote.reviewedBy}` : 'dari Spreadsheet'}</strong> pada {fmtFull(remote.updatedAt)} saat Anda sedang mengedit.
            <span>
              <button type="button" className="pt-btn" onClick={() => onUseRemote(remote)}>Muat versi terbaru</button>
            </span>
          </div>
        )}
        {conflict && (
          <div className="pt-banner is-error" role="alert">
            <strong>Konflik penyimpanan.</strong> {conflict.reviewedBy || 'Pengguna lain'} baru saja menyimpan perubahan ({fmtFull(conflict.updatedAt)}). Status sekarang: {conflict.status}, skor {conflict.totalScore ?? '—'}.
            <span>
              <button type="button" className="pt-btn" onClick={() => onUseRemote(conflict)}>Pakai data terbaru</button>
              <button type="button" className="pt-btn pt-btn-danger" onClick={() => onSave(conflict.updatedAt)} disabled={saving}>Timpa dengan perubahan saya</button>
            </span>
          </div>
        )}
        {!reg.emailVerified && <p className="pt-note">Email pendaftar belum terverifikasi. Penilaian tetap bisa diisi, tetapi pastikan pendaftar sudah memverifikasi sebelum diputuskan.</p>}

        {SCORE_CRITERIA.map((c) => (
          <fieldset className="pt-score" key={c.key}>
            <legend>{c.label}</legend>
            <small>{c.hint}</small>
            <div className="pt-score-row" role="radiogroup" aria-label={c.label}>
              {SCORE_VALUES.map((n) => (
                <button
                  type="button"
                  key={n}
                  role="radio"
                  aria-checked={draft[c.key] === n}
                  className={draft[c.key] === n ? 'is-on' : ''}
                  onClick={() => onChange({ [c.key]: draft[c.key] === n ? null : n })}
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
          <select value={draft.status} onChange={(e) => onChange({ status: e.target.value as SelectionStatus })}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="pt-field">
          <span>Catatan reviewer</span>
          <textarea rows={5} maxLength={4000} value={draft.notes} onChange={(e) => onChange({ notes: e.target.value })} placeholder="Catatan ini tersimpan di kolom Catatan Reviewer pada Spreadsheet." />
        </label>

        {FINAL_STATUSES.includes(reg.status) && !dirty && (
          <button type="button" className="pt-btn pt-btn-block" onClick={onSendDecision} disabled={busy === 'decision'}>
            {reg.decisionEmailSentAt ? `Email hasil terkirim ${fmtFull(reg.decisionEmailSentAt)} — kirim lagi` : 'Kirim email hasil seleksi'}
          </button>
        )}
      </div>

      <div className="pt-score-actions">
        <button className="pt-btn pt-btn-primary" type="submit" disabled={!dirty || saving}>
          {saving ? 'Menyimpan…' : dirty ? 'Simpan ke Spreadsheet' : 'Tidak ada perubahan'}
        </button>
        {reg.reviewedBy && <p className="pt-muted pt-small">Terakhir oleh {reg.reviewedBy} · {fmtFull(reg.updatedAt)}</p>}
      </div>
    </form>
  );
}
