import type { Metadata } from 'next';
import { About } from '@/components/home/About';
import { CtaBand } from '@/components/home/CtaBand';
import { Hero } from '@/components/home/Hero';
import { HomeScrollRestoration } from '@/components/home/HomeScrollRestoration';
import { Issues } from '@/components/home/Issues';
import { ProgramFeature } from '@/components/home/ProgramFeature';
import { Stories } from '@/components/home/Stories';
import { Teaser } from '@/components/home/Teaser';

export const metadata: Metadata = {
  title: { absolute: 'Nusantara Future Leaders 2026' },
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return (
    <>
      <HomeScrollRestoration />
      <Hero />
      <Teaser />
      <About />
      <Issues />
      <ProgramFeature />
      <Stories />
      <CtaBand />
    </>
  );
}
