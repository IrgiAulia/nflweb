import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ApiPreconnect } from '@/components/ApiPreconnect';
import { VerifyClient } from '@/components/register/VerifyClient';

export const metadata: Metadata = {
  title: 'Verifikasi Email',
  robots: { index: false, follow: false },
  // Token ada di query string: jangan bocorkan lewat header Referer ke situs lain.
  referrer: 'no-referrer',
};

export default function VerifyPage() {
  return (
    <div className="verify-wrap">
      <ApiPreconnect />
      <Suspense fallback={null}>
        <VerifyClient />
      </Suspense>
    </div>
  );
}
