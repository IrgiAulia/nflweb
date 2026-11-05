'use client';

import { useNow } from '@/components/panitia/useLive';

export function LiveBadge({ updatedAt, error }: { updatedAt: number | null; error: string }) {
  const now = useNow(1000);
  const secs = updatedAt ? Math.max(0, Math.round((now - updatedAt) / 1000)) : null;
  return (
    <span className={`live-badge${error ? ' is-error' : ''}`} role="status" title={error || 'Data disegarkan otomatis dari Google Sheets'}>
      <i aria-hidden="true"></i>
      {error ? `Terputus · ${error}` : secs === null ? 'Memuat…' : `Live · ${secs < 2 ? 'baru saja' : `${secs} dtk lalu`}`}
    </span>
  );
}
