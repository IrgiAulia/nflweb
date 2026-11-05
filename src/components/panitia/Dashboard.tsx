'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LiveBadge } from '@/components/panitia/LiveBadge';
import { useLive } from '@/components/panitia/useLive';
import { REGIONS } from '@/lib/regions';
import { MAX_TOTAL_SCORE, STATUSES, type Registration } from '@/lib/registration/types';

interface ListResponse {
  registrations: Registration[];
  driver: 'local' | 'google';
  sheetUrl: string;
}

const statusClass = (s: string) => 's-' + s.toLowerCase().replace(/\s+/g, '-');
const fmt = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export function Dashboard() {
  const { data, error, loading, updatedAt } = useLive<ListResponse>('/api/panitia/registrations', { intervalMs: 5000 });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [region, setRegion] = useState('');
  const [sort, setSort] = useState('newest');
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const seen = useRef<Map<string, string> | null>(null);

  const rows = useMemo(() => data?.registrations ?? [], [data]);

  // Tandai baris yang baru/berubah sejak polling sebelumnya (efek "realtime").
  useEffect(() => {
    if (!data) return;
    const current = new Map(rows.map((r) => [r.id, r.updatedAt]));
    if (seen.current) {
      const changed = new Set<string>();
      current.forEach((u, id) => seen.current!.get(id) !== u && changed.add(id));
      if (changed.size) {
        setFlash(changed);
        const t = window.setTimeout(() => setFlash(new Set()), 3500);
        seen.current = current;
        return () => window.clearTimeout(t);
      }
    }
    seen.current = current;
  }, [data, rows]);

  const stats = useMemo(
    () => ({
      total: rows.length,
      verified: rows.filter((r) => r.emailVerified).length,
      waiting: rows.filter((r) => r.status === 'Menunggu Review').length,
      reviewing: rows.filter((r) => r.status === 'Sedang Direview').length,
      lolos: rows.filter((r) => r.status === 'Lolos').length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!region || r.region === region) &&
        (!needle || [r.fullName, r.schoolName, r.email, r.id, r.province, r.city].some((v) => v.toLowerCase().includes(needle))),
    );
    const by: Record<string, (a: Registration, b: Registration) => number> = {
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
      score: (a, b) => (b.totalScore ?? -1) - (a.totalScore ?? -1),
      name: (a, b) => a.fullName.localeCompare(b.fullName, 'id'),
    };
    return list.sort(by[sort]);
  }, [rows, q, status, region, sort]);

  return (
    <>
      <div className="pt-head">
        <div>
          <h1>Antrean Pendaftar</h1>
          <p>Perubahan di portal dan di Google Sheets saling tersinkron otomatis.</p>
        </div>
        <div className="pt-head-actions">
          <LiveBadge updatedAt={updatedAt} error={error} />
          {data?.sheetUrl && (
            <a className="pt-btn" href={data.sheetUrl} target="_blank" rel="noopener noreferrer">
              Buka Spreadsheet ↗
            </a>
          )}
        </div>
      </div>

      {data?.driver === 'local' && (
        <p className="pt-note">Mode pengembangan: data disimpan lokal (STORAGE_DRIVER=local), belum tersambung ke Google Sheets.</p>
      )}

      <div className="pt-stats">
        <div><strong>{stats.total}</strong><span>Total pendaftar</span></div>
        <div><strong>{stats.verified}</strong><span>Email terverifikasi</span></div>
        <div><strong>{stats.waiting}</strong><span>Menunggu review</span></div>
        <div><strong>{stats.reviewing}</strong><span>Sedang direview</span></div>
        <div><strong>{stats.lolos}</strong><span>Lolos</span></div>
      </div>

      <div className="pt-filters">
        <input type="search" placeholder="Cari nama, sekolah, email, ID…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pendaftar" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status">
          <option value="">Semua status</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Filter wilayah">
          <option value="">Semua wilayah</option>
          {REGIONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Urutkan">
          <option value="newest">Terbaru</option>
          <option value="oldest">Terlama</option>
          <option value="score">Skor tertinggi</option>
          <option value="name">Nama A–Z</option>
        </select>
      </div>

      <div className="pt-table-wrap">
        <table className="pt-table">
          <thead>
            <tr>
              <th>Pendaftar</th>
              <th>Sekolah</th>
              <th>Wilayah</th>
              <th>Email</th>
              <th>Skor</th>
              <th>Status</th>
              <th>Diperbarui</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={7} className="pt-empty">Memuat data…</td></tr>}
            {!loading && filtered.length === 0 && <tr><td colSpan={7} className="pt-empty">{rows.length ? 'Tidak ada pendaftar yang cocok dengan filter.' : 'Belum ada pendaftar.'}</td></tr>}
            {filtered.map((r) => (
              <tr key={r.id} className={flash.has(r.id) ? 'is-flash' : ''}>
                <td data-label="Pendaftar">
                  <Link href={`/panitia/${r.id}`} className="pt-name">{r.fullName}</Link>
                  <small>{r.id}</small>
                </td>
                <td data-label="Sekolah">{r.schoolName}<small>{r.city}, {r.province}</small></td>
                <td data-label="Wilayah">{r.region || '—'}</td>
                <td data-label="Email"><span className={`pt-dot ${r.emailVerified ? 'ok' : 'wait'}`}>{r.emailVerified ? 'Terverifikasi' : 'Belum'}</span></td>
                <td data-label="Skor">{r.totalScore == null ? '—' : `${r.totalScore}/${MAX_TOTAL_SCORE}`}</td>
                <td data-label="Status"><span className={`pt-badge ${statusClass(r.status)}`}>{r.status}</span></td>
                <td data-label="Diperbarui">{fmt(r.updatedAt)}{r.reviewedBy && <small>oleh {r.reviewedBy}</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
