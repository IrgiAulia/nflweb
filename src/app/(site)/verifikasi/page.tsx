import type { Metadata } from 'next';
import { VerifyClient } from '@/components/register/VerifyClient';

export const metadata: Metadata = {
  title: 'Verifikasi Email',
  robots: { index: false, follow: false },
};

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <div className="verify-wrap">
      <VerifyClient token={typeof token === 'string' ? token : ''} />
    </div>
  );
}
