'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';

/**
 * Motion layer situs publik (implementasi sendiri; satu-satunya pustaka: Lenis untuk smooth scroll).
 * Bekerja lewat atribut DOM agar komponen halaman tetap Server Component:
 *   .reveal / [data-split] / [data-clip]  → kelas .is-visible saat masuk viewport
 *   [data-count]                          → angka menghitung naik
 *   [data-hero]                           → variabel --hero-p (0..1) untuk parallax hero
 *   [data-parallax]                       → variabel --py (px) untuk gambar parallax
 *   [data-deck] > [data-deck-card]        → variabel --cover (0..1) untuk kartu bertumpuk
 *   [data-tilt]                           → variabel --mx/--my/--rx/--ry mengikuti kursor
 * Semua dimatikan pada prefers-reduced-motion.
 */

let lenis: Lenis | null = null;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const headerOffset = () => (document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 96) + 8;

function scrollToHash(hash: string, immediate = false) {
  const el = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
  if (!el) return false;
  if (lenis) lenis.scrollTo(el, { offset: -headerOffset(), immediate, duration: 1.4 });
  else el.scrollIntoView({ behavior: 'auto', block: 'start' });
  return true;
}

export function MotionRoot() {
  const pathname = usePathname();

  // Smooth scroll + tautan anchor (sekali per sesi)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    let raf = requestAnimationFrame(function loop(time) {
      lenis?.raf(time);
      raf = requestAnimationFrame(loop);
    });

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
      if (scrollToHash(url.hash)) {
        e.preventDefault(); // Link Next tidak ikut menavigasi bila defaultPrevented
        history.pushState(null, '', url.hash);
      }
    };
    document.addEventListener('click', onClick, true);

    return () => {
      document.removeEventListener('click', onClick, true);
      cancelAnimationFrame(raf);
      lenis?.destroy();
      lenis = null;
    };
  }, []);

  // Pemindaian elemen tiap ganti halaman
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cleanups: (() => void)[] = [];

    // Gulir ke #hash setelah navigasi antarhalaman
    if (location.hash) {
      const t = window.setTimeout(() => scrollToHash(location.hash, true), 80);
      cleanups.push(() => window.clearTimeout(t));
    }

    if (reduce) {
      document.querySelectorAll('[data-split], .reveal, [data-clip]').forEach((el) => el.classList.add('is-visible'));
      return () => cleanups.forEach((fn) => fn());
    }

    // Masuk viewport
    const countUp = (el: HTMLElement) => {
      const target = Number(el.dataset.count || 0);
      const start = performance.now();
      const dur = 1500;
      const tick = (now: number) => {
        const p = clamp((now - start) / dur);
        el.textContent = String(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const onEnter = (observer: IntersectionObserver) => (entries: IntersectionObserverEntry[]) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add('is-visible');
        if (el.dataset.count) countUp(el);
        observer.unobserve(el);
      }
    };
    const io: IntersectionObserver = new IntersectionObserver((e) => onEnter(io)(e), { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    // Kartu ber-clip-path hanya menyisakan sliver tipis saat tersembunyi → ambang 0 agar tetap terdeteksi.
    const ioClip: IntersectionObserver = new IntersectionObserver((e) => onEnter(ioClip)(e), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll<HTMLElement>('.reveal, [data-split], [data-clip], [data-count]').forEach((el) => {
      if (el.dataset.count && !el.classList.contains('is-visible')) el.textContent = '0';
      (el.hasAttribute('data-clip') ? ioClip : io).observe(el);
    });
    cleanups.push(() => {
      io.disconnect();
      ioClip.disconnect();
    });

    // Scroll-linked: hero, parallax, kartu bertumpuk
    const hero = document.querySelector<HTMLElement>('[data-hero]');
    const parallax = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax]'));
    const decks = Array.from(document.querySelectorAll<HTMLElement>('[data-deck]')).map((deck) => Array.from(deck.querySelectorAll<HTMLElement>('[data-deck-card]')));
    let ticking = false;

    const update = () => {
      ticking = false;
      const vh = window.innerHeight;
      if (hero) {
        const r = hero.getBoundingClientRect();
        hero.style.setProperty('--hero-p', clamp(-r.top / Math.max(1, r.height)).toFixed(4));
      }
      for (const el of parallax) {
        const r = el.getBoundingClientRect();
        if (r.bottom < -300 || r.top > vh + 300) continue;
        const speed = Number(el.dataset.parallax) || 0.08;
        el.style.setProperty('--py', `${(-(r.top + r.height / 2 - vh / 2) * speed).toFixed(1)}px`);
      }
      for (const cards of decks) {
        cards.forEach((card, i) => {
          const next = cards[i + 1];
          if (!next) return;
          const nextStickyTop = parseFloat(getComputedStyle(next).top) || 0;
          const gap = next.getBoundingClientRect().top - nextStickyTop;
          card.style.setProperty('--cover', clamp(1 - gap / Math.max(1, card.offsetHeight)).toFixed(3));
        });
      }
    };
    const schedule = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    cleanups.push(() => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    });

    // Sorotan + tilt kartu (hanya perangkat dengan kursor halus)
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll<HTMLElement>('[data-tilt]').forEach((el) => {
        const move = (e: PointerEvent) => {
          const r = el.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          el.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
          el.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
          el.style.setProperty('--ry', `${((x - 0.5) * 7).toFixed(2)}deg`);
          el.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
        };
        const leave = () => {
          el.style.setProperty('--rx', '0deg');
          el.style.setProperty('--ry', '0deg');
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerleave', leave);
        cleanups.push(() => {
          el.removeEventListener('pointermove', move);
          el.removeEventListener('pointerleave', leave);
        });
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [pathname]);

  return null;
}
