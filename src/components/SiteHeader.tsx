'use client';

import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, m, useMotionValueEvent, useScroll } from 'motion/react';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { nav, registerClosedLabel, registerHref, registrationClosed } from '@/content/site';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = (usePathname() ?? '/').replace(/\/+$/, '') || '/';
  const isCurrentPage = (href: string) => {
    if (href.includes('#')) return false;
    const target = href.replace(/\/+$/, '') || '/';
    return pathname === target || (target !== '/' && pathname.startsWith(`${target}/`));
  };
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (v) => setScrolled(v > 12));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} id="beranda">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="Nusantara Future Leaders — beranda">
          <Image src="/header-logos.png" width={2048} height={214} sizes="(max-width: 960px) 148px, 320px" alt="Logo Universitas Gadjah Mada, SEMA UGM, Departemen Hubungan Luar, dan Nusantara Future Leaders" priority />
        </Link>
        <nav className="main-nav" id="mainNav" aria-label="Navigasi utama">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={isCurrentPage(item.href) ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="header-cta">
          {registrationClosed ? (
            <span className="button button-gold button-sm is-closed" aria-disabled="true">
              {registerClosedLabel}
            </span>
          ) : (
            <Link className="button button-gold button-sm" href={registerHref}>
              Daftar <span aria-hidden="true">↗</span>
            </Link>
          )}
          <button
            className="menu-toggle"
            type="button"
            aria-label={open ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={open}
            aria-controls="mobileNav"
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
        <AnimatePresence>
          {open && (
            <m.nav
              key="mobile"
              id="mobileNav"
              className="mobile-nav"
              aria-label="Navigasi utama (seluler)"
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              {nav.map((item) => (
                <Link key={item.href} href={item.href} aria-current={isCurrentPage(item.href) ? 'page' : undefined} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              ))}
              {registrationClosed ? (
                <span className="button button-gold is-closed" aria-disabled="true">
                  {registerClosedLabel}
                </span>
              ) : (
                <Link className="button button-gold" href={registerHref} onClick={() => setOpen(false)}>
                  Daftar <span aria-hidden="true">↗</span>
                </Link>
              )}
            </m.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
