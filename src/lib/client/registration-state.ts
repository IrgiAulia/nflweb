'use client';

import { useEffect, useState } from 'react';
import { registrationClosed } from '@/content/site';
import { getConfig } from '@/lib/client/api';

export interface RegistrationState {
  /** loading = belum tahu; ready = jawaban server; unknown = server tidak terjangkau (formulir tetap ditampilkan, server yang memutuskan). */
  phase: 'loading' | 'ready' | 'unknown';
  open: boolean;
  deadlineLabel: string;
  whatsappGroupUrl: string;
}

const INITIAL: RegistrationState = registrationClosed
  ? { phase: 'ready', open: false, deadlineLabel: '', whatsappGroupUrl: '' }
  : { phase: 'loading', open: true, deadlineLabel: '', whatsappGroupUrl: '' };

let inflight: Promise<RegistrationState> | null = null;

function fetchState(): Promise<RegistrationState> {
  inflight ??= getConfig()
    .then<RegistrationState>((c) => {
      const d = c.deadline ? new Date(c.deadline) : null;
      return {
        phase: 'ready',
        open: c.open,
        deadlineLabel: d && !Number.isNaN(d.getTime()) ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(d) + ' WIB' : '',
        whatsappGroupUrl: c.whatsappGroupUrl,
      };
    })
    .catch<RegistrationState>(() => {
      inflight = null; // boleh dicoba lagi pada pemuatan berikutnya
      return { ...INITIAL, phase: 'unknown' };
    });
  return inflight;
}

/** Status pendaftaran (buka/tutup, batas akhir) dibaca dari Apps Script saat halaman dibuka — tanpa deploy ulang. */
export function useRegistrationState(): RegistrationState {
  const [state, setState] = useState<RegistrationState>(INITIAL);
  useEffect(() => {
    if (registrationClosed) return; // ditutup dari sisi situs: tak perlu menanyakan Apps Script
    let alive = true;
    void fetchState().then((s) => alive && setState(s));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
