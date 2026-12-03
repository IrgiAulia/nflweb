import type { Metadata } from 'next';
import Link from 'next/link';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { activitiesPath, gugusList } from '@/content/site';

export const metadata: Metadata = {
  title: 'Gugus NFL Camp 2026 — Filosofi & Isu Strategis',
  description: 'Mengenal lima gugus NFL Camp 2026: Mosolaki (Teknologi), Tonaas (Sosial Budaya), Pangarsa (Pendidikan), Datuk (Lingkungan), dan Damang (Ekonomi).',
  alternates: { canonical: '/aktivitas/gugus' },
};

export default function GugusPage() {
  return (
    <section className="section gugus-page" aria-labelledby="gugusTitle">
      <div className="section-container">
        <Reveal className="gugus-page-header" y={18}>
          <Link className="text-link gugus-back-link" href={activitiesPath}>
            <span aria-hidden="true">←</span> Kembali ke Aktivitas
          </Link>
          <SplitText as="h1" id="gugusTitle" className="h2" parts={[{ text: 'Gugus ' }, { text: 'NFL Camp 2026', em: true }]} />
          <p className="gugus-page-intro">
            Lima nama gugus yang terinspirasi dari gelar kepemimpinan adat Nusantara, mencerminkan nilai luhur dan lima isu strategis NFL 2026.
          </p>
        </Reveal>

        <Stagger className="gugus-detail-grid" aria-label="Daftar lima gugus NFL Camp 2026">
          {gugusList.map((g, i) => (
            <StaggerItem as="article" className="card gugus-detail-card" id={g.slug} key={g.slug} lift>
              <div className="gugus-detail-top">
                <span className="phase-marker" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="gugus-issue-pill">{g.issue}</span>
              </div>
              <h2>{g.name}</h2>
              <p>{g.description}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
