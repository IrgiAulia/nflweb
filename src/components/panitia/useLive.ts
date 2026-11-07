'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LiveResult } from '@/lib/client/api';

interface Options {
  intervalMs?: number;
  enabled?: boolean;
  /** Dipanggil bila server menolak sesi (kedaluwarsa / token panitia diganti). */
  onError?: (err: unknown) => void;
}

/** Jeda polling melonggar bertahap saat data tak berubah (lihat useLive). */
const IDLE_STEPS: [after: number, factor: number][] = [
  [15, 2.5], // ±2,5 menit tanpa perubahan → ~20 dtk
  [6, 1.5], // ±50 detik tanpa perubahan → ~12 dtk
];
const idleFactor = (unchangedPolls: number) => IDLE_STEPS.find(([after]) => unchangedPolls >= after)?.[1] ?? 1;

/**
 * Polling "realtime" ke Apps Script. Server hanya menjawab ringan ({changed:false}) selama penanda revisi (`rev`)
 * tidak berubah; polling berhenti saat tab tersembunyi, segera menyegarkan saat tab kembali aktif, dan melambat
 * (backoff) bila server bermasalah. `load` selalu memakai versi terbaru tanpa mengulang langganan.
 *
 * Hemat panggilan ke Apps Script: bila data lama tidak berubah, jeda antarpolling melonggar bertahap
 * (lihat `idleFactor`) dan kembali rapat begitu ada perubahan, tab aktif lagi, atau pengguna memicu `refresh`.
 */
export function useLive<T>(load: (rev: string | null, signal: AbortSignal) => Promise<LiveResult<T>>, { intervalMs = 8000, enabled = true, onError }: Options = {}) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const rev = useRef<string | null>(null);
  const failures = useRef(0);
  const unchanged = useRef(0);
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
      unchanged.current = res.changed ? 0 : unchanged.current + 1;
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
      }, intervalMs * Math.min(6, 1 + failures.current) * idleFactor(unchanged.current));
    };
    const first = window.setTimeout(() => void refresh().then(schedule), 0);
    const onVisible = () => {
      if (document.hidden) return;
      unchanged.current = 0;
      void refresh();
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
  // Penyegaran manual (mis. setelah menyimpan) berarti pengguna sedang aktif → kembali ke jeda rapat.
  const refreshNow = useCallback(() => {
    unchanged.current = 0;
    return refresh();
  }, [refresh]);
  return { data, error, loading, updatedAt, refresh: refreshNow, mutate };
}

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
