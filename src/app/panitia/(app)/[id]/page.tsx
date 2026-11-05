import { notFound } from 'next/navigation';
import { ReviewClient } from '@/components/panitia/ReviewClient';
import { getSession } from '@/lib/auth/guard';

export const metadata = { title: 'Review Pendaftar' };

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^NFL26-[A-Z2-9]{6}$/.test(id)) notFound();
  const session = await getSession();
  return <ReviewClient id={id} role={session?.role ?? 'reviewer'} />;
}
