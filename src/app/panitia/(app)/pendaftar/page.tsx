import { Suspense } from 'react';
import { ReviewClient } from '@/components/panitia/ReviewClient';

export const metadata = { title: 'Review Pendaftar' };

// Situs statis tidak bisa membuat halaman per ID pendaftar saat build → ID dibaca dari query (?id=NFL26-XXXXXX).
export default function ReviewPage() {
  return (
    <Suspense fallback={<p className="pt-muted">Memuat…</p>}>
      <ReviewClient />
    </Suspense>
  );
}
