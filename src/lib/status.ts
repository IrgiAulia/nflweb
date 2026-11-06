import 'server-only';
import { isRegistrationOpen, registration } from '@/lib/env';

export interface RegistrationState {
  open: boolean;
  deadlineLabel: string;
  whatsappGroupUrl: string;
}

/** Status pendaftaran untuk ditampilkan di halaman publik (halaman memakai revalidate agar status tetap segar). */
export function getRegistrationState(): RegistrationState {
  const r = registration();
  return {
    open: isRegistrationOpen(),
    deadlineLabel: r.deadline
      ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' }).format(r.deadline) + ' WIB'
      : '',
    whatsappGroupUrl: r.whatsappGroupUrl,
  };
}
