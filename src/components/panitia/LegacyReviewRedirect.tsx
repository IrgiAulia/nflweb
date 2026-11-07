'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { REGISTRATION_ID } from '@/components/panitia/review-model';

/** Tautan lama /panitia/pendaftar/?id=… → /panitia/?id=… (ruang kurasi tiga kolom). */
export function LegacyReviewRedirect() {
  const router = useRouter();
  const id = useSearchParams().get('id') ?? '';
  useEffect(() => {
    router.replace(REGISTRATION_ID.test(id) ? `/panitia/?id=${id}` : '/panitia/');
  }, [router, id]);
  return <p className="pt-muted" style={{ padding: 40, textAlign: 'center' }}>Mengalihkan…</p>;
}
