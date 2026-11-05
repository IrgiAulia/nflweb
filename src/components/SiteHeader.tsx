'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { nav, registerHref } from '@/content/site';

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="site-header" id="beranda">
      <div className="header-inner">
        <Link className="brand-strip" href="/" aria-label="Nusantara Future Leaders — beranda">
          {/* Logo gabungan 4 institusi; <img> biasa agar aturan CSS asli (max-height, object-fit) tetap berlaku */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/header-logos.png" width={2048} height={214} alt="Logo Universitas Gadjah Mada, SEMA UGM, Departemen Hubungan Luar, dan Nusantara Future Leaders" />
        </Link>
        <button
          className="menu-toggle"
          type="button"
          aria-label={open ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={open}
          aria-controls="mainNav"
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
        <nav className={`main-nav${open ? ' is-open' : ''}`} id="mainNav" aria-label="Navigasi utama">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link className="nav-register" href={registerHref} onClick={() => setOpen(false)}>
            Daftar <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
