import type { Metadata } from 'next';
import { Partners } from '@/components/Partners';
import { Agenda } from '@/components/program/Agenda';
import { Benefits } from '@/components/program/Benefits';
import { Dimensions } from '@/components/program/Dimensions';
import { Faq } from '@/components/program/Faq';
import { ProgramHero } from '@/components/program/ProgramHero';
import { Requirements } from '@/components/program/Requirements';
import { Selection } from '@/components/program/Selection';
import { RegistrationSection } from '@/components/register/RegistrationSection';
import { getRegistrationState } from '@/lib/status';

// Status pendaftaran disegarkan tiap menit.
export const revalidate = 60;

export const metadata: Metadata = {
  title: 'NFL Camp 2026 — Program, Jadwal & Pendaftaran',
  description: 'Detail program NFL Camp 2026: kegiatan, benefit, rangkaian acara, tahapan seleksi, persyaratan, dan formulir pendaftaran.',
  alternates: { canonical: '/nfl-2026' },
};

export default function ProgramPage() {
  const state = getRegistrationState();
  return (
    <>
      <ProgramHero />
      <Dimensions />
      <Benefits />
      <Agenda />
      <Selection />
      <Requirements />
      <RegistrationSection state={state} />
      <Faq />
      <Partners />
    </>
  );
}
