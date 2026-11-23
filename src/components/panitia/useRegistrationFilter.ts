'use client';

import { useMemo, useState } from 'react';
import { STATUSES, type Registration } from '@/lib/registration/types';

export type SortKey = 'newest' | 'oldest' | 'score' | 'name';

const SORTERS: Record<SortKey, (a: Registration, b: Registration) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
  score: (a, b) => (b.totalScore ?? -1) - (a.totalScore ?? -1),
  name: (a, b) => a.fullName.localeCompare(b.fullName, 'id'),
};

/** Pencarian, filter status/wilayah, urutan, dan hitungan per status untuk daftar pendaftar. */
export function useRegistrationFilter(rows: Registration[]) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<SortKey>('newest');

  const counts = useMemo(() => {
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<string, number>;
    for (const r of rows) {
      byStatus[r.status] = (byStatus[r.status] ?? 0) + 1;
    }
    return { total: rows.length, byStatus };
  }, [rows]);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows
      .filter(
        (r) =>
          (!status || r.status === status) &&
          (!needle || [r.fullName, r.schoolName, r.orgName, r.email, r.id].some((v) => v.toLowerCase().includes(needle))),
      )
      .sort(SORTERS[sort]);
  }, [rows, q, status, sort]);

  const filtering = Boolean(q.trim() || status);
  return { q, setQ, status, setStatus, sort, setSort, counts, visible, filtering };
}
