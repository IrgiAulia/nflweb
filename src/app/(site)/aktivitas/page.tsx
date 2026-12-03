import type { Metadata } from 'next';
import { ActivitiesTop } from '@/components/aktivitas/ActivitiesTop';

export const metadata: Metadata = {
  title: 'Aktivitas NFL 2026 — Gugus NFL Camp 2026',
  description: 'Informasi Gugus NFL Camp 2026 pada halaman Aktivitas Nusantara Future Leaders 2026.',
  alternates: { canonical: '/aktivitas' },
};

export default function ActivitiesPage() {
  return <ActivitiesTop />;
}
