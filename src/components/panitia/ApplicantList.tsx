'use client';

import { memo, useEffect, useRef } from 'react';
import { LiveBadge } from '@/components/panitia/LiveBadge';
import { statusClass } from '@/components/panitia/review-model';
import type { SortKey, useRegistrationFilter } from '@/components/panitia/useRegistrationFilter';
import { REGIONS } from '@/lib/regions';
import { MAX_TOTAL_SCORE, STATUSES, type Registration } from '@/lib/registration/types';

type Filter = ReturnType<typeof useRegistrationFilter>;

interface Props {
  filter: Filter;
  selectedId: string | null;
  /** Pendaftar dengan perubahan penilaian yang belum disimpan. */
  unsavedIds: ReadonlySet<string>;
  /** Pendaftar yang baru/berubah sejak polling sebelumnya. */
  flashIds: ReadonlySet<string>;
  loading: boolean;
  error: string;
  updatedAt: number | null;
  sheetUrl?: string;
  onSelect: (id: string) => void;
}

interface ItemProps {
  r: Registration;
  selected: boolean;
  unsaved: boolean;
  flash: boolean;
  onSelect: (id: string) => void;
}

const Item = memo(function Item({ r, selected, unsaved, flash, onSelect }: ItemProps) {
  return (
    <li>
      <button type="button" className={`pt-item${selected ? ' is-selected' : ''}${flash ? ' is-flash' : ''}`} data-id={r.id} aria-current={selected ? 'true' : undefined} onClick={() => onSelect(r.id)}>
        <span className="pt-item-top">
          <span className="pt-item-name">{r.fullName}</span>
          {unsaved && <i className="pt-unsaved" title="Penilaian belum disimpan" role="img" aria-label="Penilaian belum disimpan" />}
          <span className="pt-item-score">{r.totalScore == null ? '—' : `${r.totalScore}/${MAX_TOTAL_SCORE}`}</span>
        </span>
        <span className="pt-item-sub">{r.schoolName}{r.province ? ` · ${r.province}` : ''}</span>
        <span className="pt-item-meta">
          <span className={`pt-badge ${statusClass(r.status)}`}>{r.status}</span>
          <span className={`pt-dot ${r.emailVerified ? 'ok' : 'wait'}`}>{r.emailVerified ? 'Email terverifikasi' : 'Email belum'}</span>
        </span>
      </button>
    </li>
  );
});

/** Sidebar kiri: daftar pendaftar + status seleksi, dengan pencarian, filter, dan urutan. ↑/↓ memindah pilihan. */
export function ApplicantList({ filter, selectedId, unsavedIds, flashIds, loading, error, updatedAt, sheetUrl, onSelect }: Props) {
  const { q, setQ, status, setStatus, region, setRegion, sort, setSort, counts, visible, filtering } = filter;
  const listRef = useRef<HTMLUListElement>(null);

  // Jaga item terpilih tetap terlihat (mis. setelah tombol Sebelumnya/Berikutnya di panel tengah).
  useEffect(() => {
    if (!selectedId) return;
    listRef.current?.querySelector<HTMLElement>(`[data-id="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedId]);

  function onKeyDown(e: React.KeyboardEvent<HTMLUListElement>) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const at = visible.findIndex((r) => r.id === selectedId);
    const next = visible[Math.min(visible.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (!next) return;
    onSelect(next.id);
    listRef.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
  }

  return (
    <>
      <div className="pt-list-head">
        <div className="pt-list-title">
          <h2>Pendaftar</h2>
          <span className="pt-muted pt-small">{counts.total} total · {counts.verified} email terverifikasi</span>
        </div>
        <div className="pt-list-meta">
          <LiveBadge updatedAt={updatedAt} error={error} />
          {sheetUrl && <a className="pt-link" href={sheetUrl} target="_blank" rel="noopener noreferrer">Spreadsheet ↗</a>}
        </div>
      </div>

      <div className="pt-list-filters">
        <input type="search" placeholder="Cari nama, sekolah, email, ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pendaftar" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
          <option value="">Semua status ({counts.total})</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s} ({counts.byStatus[s] ?? 0})</option>)}
        </select>
        <div className="pt-list-filters-row">
          <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter wilayah">
            <option value="">Semua wilayah</option>
            {REGIONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Urutkan">
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="score">Skor tertinggi</option>
            <option value="name">Nama A–Z</option>
          </select>
        </div>
      </div>

      <p className="pt-list-count" aria-live="polite">{filtering ? `${visible.length} dari ${counts.total} pendaftar` : `${visible.length} pendaftar`}</p>

      <ul className="pt-list" ref={listRef} onKeyDown={onKeyDown} aria-label="Daftar pendaftar">
        {loading && <li className="pt-empty">Memuat data…</li>}
        {!loading && visible.length === 0 && <li className="pt-empty">{counts.total ? 'Tidak ada pendaftar yang cocok dengan filter.' : 'Belum ada pendaftar.'}</li>}
        {visible.map((r) => (
          <Item key={r.id} r={r} selected={r.id === selectedId} unsaved={unsavedIds.has(r.id)} flash={flashIds.has(r.id)} onSelect={onSelect} />
        ))}
      </ul>
    </>
  );
}
