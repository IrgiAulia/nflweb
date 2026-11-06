'use client';

import Link from 'next/link';
import { registerHref } from '@/content/site';
import { useRegistrationState } from '@/lib/client/registration-state';

/** Tombol status pendaftaran di beranda; status dibaca dari server saat halaman dibuka. */
export function RegistrationPill() {
  const state = useRegistrationState();
  const label = state.phase === 'loading' ? 'Memeriksa…' : state.phase === 'unknown' ? 'Lihat detail' : state.open ? 'Dibuka' : 'Ditutup';
  return (
    <Link className={`button button-outline status-pill${state.phase === 'ready' && !state.open ? ' is-closed' : ''}`} href={registerHref}>
      <i aria-hidden="true"></i> Status Pendaftaran: {label}
    </Link>
  );
}
