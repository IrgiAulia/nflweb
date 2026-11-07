'use client';

import { useCallback, useEffect, useState } from 'react';

/** Hitung mundur dalam detik (mis. jeda sebelum boleh meminta kirim ulang email). */
export function useCountdown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!until) return;
    const t = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= until) window.clearInterval(t);
    }, 500);
    return () => window.clearInterval(t);
  }, [until]);
  const start = useCallback((seconds: number) => {
    const n = Date.now();
    setNow(n);
    setUntil(n + seconds * 1000);
  }, []);
  return { left: until > now ? Math.ceil((until - now) / 1000) : 0, start };
}
