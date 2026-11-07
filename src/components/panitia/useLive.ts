'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveResult } from '@/lib/client/api';

interface Options {
  intervalMs?: number;
  enabled?: boolean;
  /** Dipanggil bila server menolak sesi (kedaluwarsa / token panitia diganti). */
  onError?: (err: unknown) => void;
}

/**
 * Polling "realtime" ke Apps Script. Server hanya menjawab ringan ({changed:false}) selama penanda revisi (`rev`)
 * tidak berubah; polling berhenti saat tab tersembunyi, segera menyegarkan saat tab kembali aktif, dan melambat
 * (backoff) bila server bermasalah. `load` selalu memakai versi terbaru tanpa mengulang langganan.
 */
export function useLive<T>(load: (rev: string | null, signal: AbortSignal) => Promise<LiveResult<T>>, { intervalMs = 8000, enabled = true, onError }: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const rev = useRef<string | null>(null);
  const failures = useRef(0);
  const inflight = useRef(false);
  const loadRef = useRef(load);
  const onErrorRef = useRef(onError);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    loadRef.current = load;
    onErrorRef.current = onError;
  });

  const refresh = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    const ctrl = new AbortController();
    abort.current = ctrl;
    try {
      const res = await loadRef.current(rev.current, ctrl.signal);
      if (ctrl.signal.aborted) return;
      rev.current = res.rev;
      if (res.changed) {
        const { rev: _rev, changed: _changed, ...rest } = res;
        void _rev;
        void _changed;
        setData(rest as T);
      }
      setUpdatedAt(Date.now());
      setError('');
      failures.current = 0;
    } catch (e) {
      if (ctrl.signal.aborted) return;
      failures.current += 1;
      setError(e instanceof Error ? e.message : 'Gagal memuat');
      onErrorRef.current?.(e);
    } finally {
      inflight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let stopped = false;
    let timer: number | undefined;
    const schedule = () => {
      if (stopped) return;
      timer = window.setTimeout(async () => {
        if (!document.hidden) await refresh();
        schedule();
      }, intervalMs * Math.min(6, 1 + failures.current));
    };
    const first = window.setTimeout(() => void refresh().then(schedule), 0);
    const onVisible = () => {
      if (!document.hidden) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      abort.current?.abort();
      window.clearTimeout(first);
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, refresh]);

  /** Ganti data lokal segera (mis. setelah menyimpan); pembaruan fungsi memakai data terbaru, bukan salinan lama. */
  const mutate = useCallback((next: T | null | ((prev: T | null) => T | null)) => setData(next), []);
  return { data, error, loading, updatedAt, refresh, mutate };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
