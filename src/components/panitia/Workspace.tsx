'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApplicantList } from '@/components/panitia/ApplicantList';
import { DocumentPane } from '@/components/panitia/DocumentPane';
import { usePortal } from '@/components/panitia/PortalShell';
import { ScorePanel } from '@/components/panitia/ScorePanel';
import { REGISTRATION_ID, sameDraft, toDraft, type Draft } from '@/components/panitia/review-model';
import { useFileCache } from '@/components/panitia/useFileCache';
import { useLive } from '@/components/panitia/useLive';
import { useRegistrationFilter } from '@/components/panitia/useRegistrationFilter';
import { ApiFailure, pollRegistrations, resendToRegistrant, reviewRegistration, sendDecision } from '@/lib/client/api';
import type { FileKind } from '@/lib/registration/files';
import type { Registration } from '@/lib/registration/types';

/** Perubahan yang belum disimpan untuk satu pendaftar, beserta versi yang menjadi dasarnya (untuk mendeteksi konflik). */
interface Edit {
  draft: Draft;
  base: Registration;
}
type Pane = 'list' | 'docs' | 'score';
const PANES: { key: Pane; label: string }[] = [
  { key: 'list', label: 'Pendaftar' },
  { key: 'docs', label: 'Berkas' },
  { key: 'score', label: 'Penilaian' },
];
const NO_ROWS: Registration[] = [];

/** ID awal dari alamat (/panitia/?id=NFL26-XXXXXX). Situs statis: tidak ada rute per pendaftar. */
function idFromLocation(): string | null {
  const id = new URLSearchParams(window.location.search).get('id') ?? '';
  return REGISTRATION_ID.test(id) ? id : null;
}

/**
 * Ruang kurasi tiga kolom: daftar pendaftar + status (kiri), berkas (tengah), penilaian (kanan).
 * Satu polling untuk seluruh daftar; pendaftar terpilih dibaca dari daftar itu (tanpa polling kedua).
 * Layar sempit (< 1024px) menampilkan satu panel sekaligus lewat tab di atas.
 */
export function Workspace() {
  const { session, handleAuthError } = usePortal();
  const { data, error, loading, updatedAt, refresh, mutate } = useLive((rev, signal) => pollRegistrations(session, rev, signal), { intervalMs: 8000, onError: handleAuthError });
  const rows = data?.registrations ?? NO_ROWS;
  const filter = useRegistrationFilter(rows);
  const files = useFileCache(session, handleAuthError);

  const [pickedId, setPickedId] = useState<string | null>(idFromLocation);
  const [pane, setPane] = useState<Pane>('list');
  const [tab, setTab] = useState<FileKind>('essay');
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [conflict, setConflict] = useState<Registration | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const [flashIds, setFlashIds] = useState<ReadonlySet<string>>(new Set());
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const notify = useCallback((kind: 'ok' | 'err', text: string) => {
    setToast({ kind, text });
    window.setTimeout(() => setToast((t) => (t?.text === text ? null : t)), 4500);
  }, []);

  // ───────── pendaftar terpilih ─────────
  // Tanpa pilihan eksplisit, yang pertama di daftar terbuka. ID di alamat yang tidak ada di data → pesan, bukan pendaftar lain.
  const firstId = filter.visible[0]?.id;
  if (pickedId === null && firstId) setPickedId(firstId); // pilihan awal: sekali, lalu tidak ikut bergeser saat filter diubah
  const selectedId = pickedId;
  const reg = useMemo(() => rows.find((r) => r.id === selectedId), [rows, selectedId]);
  const missing = Boolean(pickedId && data && !reg);

  const select = useCallback((id: string) => {
    setPickedId(id);
    setPane('docs');
    window.history.replaceState(null, '', `/panitia/?id=${id}`);
  }, []);
  const step = (dir: 1 | -1) => {
    const list = filter.visible;
    const at = list.findIndex((r) => r.id === selectedId);
    return list[at === -1 ? 0 : at + dir]?.id;
  };
  const prevId = step(-1);
  const nextId = step(1);

  // ───────── draf penilaian (disimpan per pendaftar; pindah pendaftar tidak menghilangkan isiannya) ─────────
  const edit = reg ? edits[reg.id] : undefined;
  const base = edit?.base ?? reg;
  const draft = edit?.draft ?? (reg ? toDraft(reg) : undefined);
  const dirty = Boolean(edit);
  // Versi di server berubah (rekan/Spreadsheet) sejak draf ini mulai diedit.
  const remote = reg && edit && reg.updatedAt !== edit.base.updatedAt ? reg : null;
  const unsavedIds = useMemo(() => new Set(Object.keys(edits)), [edits]);
  const shownConflict = conflict && conflict.id === reg?.id ? conflict : null;

  const change = (patch: Partial<Draft>) => {
    if (!reg) return;
    setEdits((prev) => {
      const cur = prev[reg.id];
      const from = cur?.base ?? reg;
      const next = { ...(cur?.draft ?? toDraft(reg)), ...patch };
      const copy = { ...prev };
      if (sameDraft(next, toDraft(from))) delete copy[reg.id];
      else copy[reg.id] = { draft: next, base: from };
      return copy;
    });
  };

  /** Ganti satu baris di daftar dengan versi terbaru dari server (tanpa menunggu polling berikutnya). */
  const upsert = (registration: Registration) => {
    mutate((prev) => prev && { ...prev, registrations: prev.registrations.map((r) => (r.id === registration.id ? registration : r)) });
  };
  const dropEdit = (id: string) =>
    setEdits((prev) => {
      if (!prev[id]) return prev;
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });

  const ownSave = useRef('');
  async function save(expected: string) {
    if (!reg || !edit) return;
    const id = reg.id;
    setSavingId(id);
    try {
      const { registration } = await reviewRegistration(session, id, edit.draft, expected);
      ownSave.current = registration.updatedAt;
      upsert(registration);
      dropEdit(id);
      setConflict(null);
      notify('ok', 'Tersimpan ke Spreadsheet');
    } catch (err) {
      if (handleAuthError(err)) return;
      if (err instanceof ApiFailure && err.code === 'conflict' && err.extra.registration) setConflict(err.extra.registration as Registration);
      else notify('err', err instanceof ApiFailure ? err.message : 'Gagal menyimpan');
    } finally {
      setSavingId(null);
    }
  }

  function adoptLatest(latest: Registration) {
    ownSave.current = latest.updatedAt;
    upsert(latest);
    dropEdit(latest.id);
    setConflict(null);
  }

  async function sendEmail(type: 'verification' | 'decision') {
    if (!reg) return;
    if (!window.confirm(type === 'verification' ? 'Kirim ulang email verifikasi ke pendaftar?' : 'Kirim email hasil seleksi ke pendaftar? Tindakan ini tidak dapat dibatalkan.')) return;
    setBusy(type);
    try {
      if (type === 'verification') await resendToRegistrant(session, reg.id);
      else await sendDecision(session, reg.id, Boolean(reg.decisionEmailSentAt));
      notify('ok', 'Email terkirim');
      void refresh();
    } catch (err) {
      if (!handleAuthError(err)) notify('err', err instanceof ApiFailure ? err.message : 'Email gagal dikirim');
    } finally {
      setBusy('');
    }
  }

  // ───────── efek samping ─────────
  // Tandai baris yang baru/berubah sejak polling sebelumnya (efek "realtime").
  const seen = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!data) return;
    const current = new Map(data.registrations.map((r) => [r.id, r.updatedAt]));
    if (seen.current) {
      const changed = new Set<string>();
      current.forEach((u, id) => seen.current!.get(id) !== u && changed.add(id));
      if (changed.size) {
        setFlashIds(changed);
        const t = window.setTimeout(() => setFlashIds(new Set()), 3500);
        seen.current = current;
        return () => window.clearTimeout(t);
      }
    }
    seen.current = current;
  }, [data]);

  // Beri tahu bila pendaftar yang sedang dilihat (dan belum Anda ubah) diperbarui orang lain.
  const lastVersion = useRef<{ id: string; at: string } | null>(null);
  useEffect(() => {
    if (!reg) return;
    const prev = lastVersion.current;
    lastVersion.current = { id: reg.id, at: reg.updatedAt };
    if (prev && prev.id === reg.id && prev.at !== reg.updatedAt && !edits[reg.id] && ownSave.current !== reg.updatedAt) {
      notify('ok', `Diperbarui ${reg.reviewedBy ? `oleh ${reg.reviewedBy}` : 'dari Spreadsheet'}`);
    }
  }, [reg, edits, notify]);

  // Peringatan sebelum menutup tab bila ada perubahan belum disimpan.
  useEffect(() => {
    if (!unsavedIds.size) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [unsavedIds]);

  return (
    <div className="pt-ws" data-pane={pane}>
      <div className="pt-panes" role="tablist" aria-label="Panel">
        {PANES.map((p) => (
          <button key={p.key} type="button" role="tab" aria-selected={pane === p.key} onClick={() => setPane(p.key)}>
            {p.label}
            {p.key === 'score' && dirty && <i className="pt-unsaved" aria-hidden="true" />}
          </button>
        ))}
      </div>

      <section className="pt-pane pt-pane-list" aria-label="Daftar pendaftar">
        <ApplicantList filter={filter} selectedId={selectedId} unsavedIds={unsavedIds} flashIds={flashIds} loading={loading} error={error} updatedAt={updatedAt} sheetUrl={data?.sheetUrl} onSelect={select} />
      </section>

      <section className="pt-pane pt-pane-docs" aria-label="Berkas pendaftar">
        {reg ? (
          <DocumentPane
            reg={reg}
            tab={tab}
            onTab={setTab}
            getFile={files.get}
            loadFile={files.load}
            onPrev={prevId ? () => select(prevId) : undefined}
            onNext={nextId ? () => select(nextId) : undefined}
            onResendVerification={() => void sendEmail('verification')}
            busy={busy === 'verification'}
          />
        ) : (
          <p className="pt-muted pt-pane-empty">{missing ? `Pendaftar ${pickedId} tidak ditemukan.` : loading ? 'Memuat data pendaftar…' : error && !data ? `Tidak dapat memuat pendaftar: ${error}` : 'Belum ada pendaftar.'}</p>
        )}
      </section>

      <aside className="pt-pane pt-pane-score" aria-label="Penilaian">
        {reg && base && draft ? (
          <ScorePanel
            key={reg.id}
            reg={reg}
            expectedUpdatedAt={base.updatedAt}
            draft={draft}
            dirty={dirty}
            saving={savingId === reg.id}
            remote={remote}
            conflict={shownConflict}
            busy={busy}
            onChange={change}
            onSave={(expected) => void save(expected)}
            onUseRemote={adoptLatest}
            onSendDecision={() => void sendEmail('decision')}
          />
        ) : (
          <p className="pt-muted pt-pane-empty">Pilih pendaftar untuk mulai menilai.</p>
        )}
      </aside>

      {toast && <div className={`pt-toast ${toast.kind === 'err' ? 'is-error' : ''}`} role="status">{toast.text}</div>}
    </div>
  );
}
