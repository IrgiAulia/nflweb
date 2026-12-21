import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { activityAgenda } from '@/content/activity-agenda';
import { activitiesPath } from '@/content/site';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

const ORNAMENTS = [
  { name: 'ukel', tone: 'magenta', size: 48, x: '93%', y: '2%', rotate: -8, opacity: 0.65, hideSm: true },
  { name: 'bintang', tone: 'gold', size: 26, x: '48%', y: '2%', rotate: 10, opacity: 0.58, hideSm: true },
  { name: 'kawung', tone: 'forest', size: 38, x: '2%', y: '45%', rotate: 12, opacity: 0.3, hideSm: true },
  { name: 'kembang-kecil', tone: 'gold', size: 32, x: '95%', y: '88%', rotate: -6, opacity: 0.38, hideSm: true },
] satisfies readonly FloatSpec[];

export const metadata: Metadata = {
  title: 'Agenda Kegiatan NFL Camp 2026',
  description: 'Jadwal kegiatan harian NFL Camp 2026.',
};

export function generateStaticParams() {
  return activityAgenda.map(({ slug }) => ({ day: slug }));
}

export default async function ActivityAgendaPage({
  params,
}: {
  params: Promise<{ day: string }>;
}) {
  const { day } = await params;
  const agendaIndex = activityAgenda.findIndex((item) => item.slug === day);
  const agenda = activityAgenda[agendaIndex];

  if (!agenda) notFound();

  const previousAgenda = activityAgenda[agendaIndex - 1];
  const nextAgenda = activityAgenda[agendaIndex + 1];

  return (
    <section className={`section agenda-page agenda-tone-${agenda.day}`} aria-labelledby="agendaTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container">
        <nav
          className={`agenda-day-nav${!previousAgenda ? ' agenda-day-nav-next-only' : ''}${!nextAgenda ? ' agenda-day-nav-previous-only' : ''}`}
          aria-label="Navigasi agenda harian"
        >
          {previousAgenda && (
            <Link
              className="text-link agenda-day-link agenda-day-link-previous"
              href={`/aktivitas/agenda/${previousAgenda.slug}`}
              aria-label={`Hari sebelumnya, Hari ke-${previousAgenda.day}`}
            >
              <span aria-hidden="true">←</span>
              Hari ke-{previousAgenda.day}
            </Link>
          )}
          {nextAgenda && (
            <Link
              className="text-link agenda-day-link agenda-day-link-next"
              href={`/aktivitas/agenda/${nextAgenda.slug}`}
              aria-label={`Hari berikutnya, Hari ke-${nextAgenda.day}`}
            >
              Hari ke-{nextAgenda.day}
              <span aria-hidden="true">→</span>
            </Link>
          )}
        </nav>

        <header className="agenda-page-header">
          <h1 id="agendaTitle" className="h2">
            Agenda <em>Kegiatan</em>
          </h1>
          <p>
            <strong>Hari ke-{agenda.day}</strong>
            <span>{agenda.date}</span>
          </p>
        </header>

        <div className="agenda-table-wrap">
          <table className="agenda-table">
            <thead>
              <tr>
                <th scope="col">Waktu</th>
                <th scope="col">Kegiatan</th>
                <th scope="col">Lokasi</th>
              </tr>
            </thead>
            <tbody>
              {agenda.entries.map((entry, index) => (
                <tr key={`${entry.time}-${index}`}>
                  <td>{entry.time} WIB</td>
                  <td>{entry.activity}</td>
                  <td>{entry.location}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link className="text-link agenda-back-link" href={activitiesPath}>
          <span aria-hidden="true">←</span> Kembali ke Aktivitas
        </Link>
      </div>
    </section>
  );
}
