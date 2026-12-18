'use client';

import { useEffect } from 'react';

const HOME_SCROLL_KEY = 'nfl-home-scroll-y';

export function HomeScrollRestoration() {
  useEffect(() => {
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
    const savedPosition = sessionStorage.getItem(HOME_SCROLL_KEY);

    if (entry?.type === 'reload' && savedPosition !== null) {
      const position = Number(savedPosition);
      if (Number.isFinite(position) && position >= 0) {
        const root = document.documentElement;
        const previousScrollBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, position);
        root.style.scrollBehavior = previousScrollBehavior;
      } else {
        sessionStorage.removeItem(HOME_SCROLL_KEY);
      }
    } else {
      sessionStorage.removeItem(HOME_SCROLL_KEY);
    }

    let pendingSave: number | null = null;
    const savePosition = () => {
      if (pendingSave !== null) return;

      pendingSave = window.requestAnimationFrame(() => {
        sessionStorage.setItem(HOME_SCROLL_KEY, String(Math.round(window.scrollY)));
        pendingSave = null;
      });
    };
    const savePositionImmediately = () => {
      if (pendingSave !== null) {
        window.cancelAnimationFrame(pendingSave);
        pendingSave = null;
      }
      sessionStorage.setItem(HOME_SCROLL_KEY, String(Math.round(window.scrollY)));
    };

    window.addEventListener('scroll', savePosition, { passive: true });
    window.addEventListener('pagehide', savePositionImmediately);

    return () => {
      savePositionImmediately();
      window.removeEventListener('scroll', savePosition);
      window.removeEventListener('pagehide', savePositionImmediately);
    };
  }, []);

  return null;
}
