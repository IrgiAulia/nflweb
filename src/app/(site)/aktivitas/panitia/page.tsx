import type { Metadata } from 'next';
import Link from 'next/link';
import { CommitteeGallery } from '@/components/aktivitas/CommitteeGallery';
import { activitiesPath } from '@/content/site';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

const ORNAMENTS = [
  { name: 'gunungan', tone: 'forest', size: 58, x: '93%', y: '1%', rotate: -8, opacity: 0.72, hideSm: true },
  { name: 'kawung', tone: 'gold', size: 28, x: '50%', y: '2%', rotate: 10, opacity: 0.58, hideSm: true },
  { name: 'bintang', tone: 'magenta', size: 26, x: '2%', y: '34%', rotate: -8, opacity: 0.34, hideSm: true },
  { name: 'kitiran', tone: 'gold', size: 40, x: '96%', y: '66%', rotate: 12, opacity: 0.38, hideSm: true },
  { name: 'kembang-kecil', tone: 'forest', size: 28, x: '3%', y: '91%', rotate: 10, opacity: 0.34, hideSm: true },
] satisfies readonly FloatSpec[];

export const metadata: Metadata = {
  title: 'Panitia NFL 2026',
  description: 'Orang-orang di balik kemeriahan NFL 2026.',
  alternates: { canonical: '/aktivitas/panitia' },
};

export default function CommitteePage() {
  return (
    <section className="section committee-page" aria-labelledby="committeeTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container">
        <header className="committee-page-header">
          <Link className="text-link gugus-back-link" href={activitiesPath}>
            <span aria-hidden="true">←</span> Kembali ke Aktivitas
          </Link>
          <h1 id="committeeTitle" className="h2">
            Panitia NFL 2026
          </h1>
          <p>Orang-orang di balik kemeriahan NFL 2026.</p>
        </header>

        <CommitteeGallery />
      </div>
    </section>
  );
}
