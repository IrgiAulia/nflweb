'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Options {
  intervalMs?: number;
  enabled?: boolean;
}

/**
 * Polling "realtime": ambil ulang tiap `intervalMs`, hemat bandwidth lewat ETag, berhenti saat tab tersembunyi,
 * langsung menyegarkan saat tab kembali aktif, dan mundur (backoff) bila server/penyimpanan bermasalah.
 */
export function useLive<T>(url: string, { intervalMs = 5000, enabled = true }: Options = {}) {
  const router = useRouter();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const etag = useRef<string | null>(null);
  const failures = useRef(0);
  const timer = useRef<number | null>(null);
  const inflight = useRef(false);

  const load = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    try {
      const res = await fetch(url, { cache: 'no-store', headers: etag.current ? { 'If-None-Match': etag.current } : undefined });
      if (res.status === 401) {
        router.replace('/panitia/login');
        return;
      }
      if (res.status === 304) {
        setUpdatedAt(Date.now());
        setError('');
      } else if (res.ok) {
        etag.current = res.headers.get('ETag');
        setData((await res.json()) as T);
        setUpdatedAt(Date.now());
        setError('');
      } else {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `HTTP ${res.status}`);
      }
      failures.current = 0;
    } catch (e) {
      failures.current += 1;
      setError(e instanceof Error ? e.message : 'Gagal memuat');
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, [url, router]);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    const schedule = () => {
      if (stopped) return;
      const delay = intervalMs * Math.min(6, 1 + failures.current);
      timer.current = window.setTimeout(async () => {
        if (!document.hidden) await load();
        schedule();
      }, delay);
    };
    const first = window.setTimeout(() => void load().then(schedule), 0);
    const onVisible = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(first);
      if (timer.current) window.clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, load]);

  const mutate = useCallback((next: T) => setData(next), []);
  return { data, error, loading, updatedAt, refresh: load, mutate };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
