import type { Metadata } from 'next';
import Link from 'next/link';
import { CommitteeGallery } from '@/components/aktivitas/CommitteeGallery';
import { activitiesPath } from '@/content/site';

export const metadata: Metadata = {
  title: 'Panitia NFL 2026',
  description: 'Orang-orang di balik kemeriahan NFL 2026.',
  alternates: { canonical: '/aktivitas/panitia' },
};

export default function CommitteePage() {
  return (
    <section className="section committee-page" aria-labelledby="committeeTitle">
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
