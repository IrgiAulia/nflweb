import type { Metadata } from 'next';
import { About } from '@/components/home/About';
import { CtaBand } from '@/components/home/CtaBand';
import { Hero } from '@/components/home/Hero';
import { Issues } from '@/components/home/Issues';
import { ProgramFeature } from '@/components/home/ProgramFeature';
import { Stories } from '@/components/home/Stories';
import { Partners } from '@/components/Partners';
import { getRegistrationState } from '@/lib/status';

// Status pendaftaran (buka/tutup + batas akhir) disegarkan tiap menit tanpa deploy ulang.
export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Nusantara Future Leaders 2026' },
  alternates: { canonical: '/' },
};

export default function HomePage() {
  const state = getRegistrationState();
  return (
    <>
      <Hero />
      <About />
      <Issues />
      <ProgramFeature state={state} />
      <Stories />
      <CtaBand />
      <Partners />
    </>
  );
}
