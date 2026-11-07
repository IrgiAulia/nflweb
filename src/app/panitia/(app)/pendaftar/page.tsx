import { Suspense } from 'react';
import { LegacyReviewRedirect } from '@/components/panitia/LegacyReviewRedirect';

export const metadata = { title: 'Kurasi Pendaftar' };

// Tautan lama /panitia/pendaftar/?id=… dialihkan ke ruang kurasi satu halaman (/panitia/?id=…).
export default function ReviewPage() {
  return (
    <Suspense fallback={null}>
      <LegacyReviewRedirect />
    </Suspense>
  );
}
