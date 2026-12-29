'use client';

import Image from 'next/image';
import Link from 'next/link';
import { m } from 'motion/react';
import type { CSSProperties } from 'react';
import { EASE } from '@/components/motion/Reveal';
import { committeePath, gugusList, gugusPath } from '@/content/site';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

const activityDays = [
  { day: 1, date: '19 Desember', image: '/aktivitas/DSC03740.JPG' },
  { day: 2, date: '20 Desember', image: '/aktivitas/DSC00154.JPG' },
  { day: 3, date: '21 Desember', image: '/aktivitas/DSC04717.JPG' },
  { day: 4, date: '22 Desember', image: '/aktivitas/DSC04394.JPG' },
  { day: 5, date: '23 Desember', image: '/aktivitas/DSC06735.JPG' },
];

const ORNAMENTS = [
  { name: 'gunungan', tone: 'forest', size: 64, x: '93%', y: '1%', rotate: -8, opacity: 0.8, hideSm: true },
  { name: 'kitir', tone: 'magenta', size: 30, x: '50%', y: '3%', rotate: 10, opacity: 0.6, hideSm: true },
  { name: 'bintang', tone: 'gold', size: 26, x: '3%', y: '38%', rotate: 8, opacity: 0.45, hideSm: true },
  { name: 'kawung', tone: 'forest', size: 42, x: '95%', y: '74%', rotate: -12, opacity: 0.38, hideSm: true },
] satisfies readonly FloatSpec[];

/** Kartu gugus memakai poster resmi tiap gugus (Figma "NFL - RESMI") dengan warna palet masing-masing. */
export function ActivitiesTop() {
  return (
    <section className="section activities-top" aria-labelledby="activitiesTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container">
        <m.div
          className="activities-header"
          data-m=""
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <h1 id="activitiesTitle" className="h2 activities-page-title">
            NFL <em>Camp 2026</em>
          </h1>
        </m.div>

        <div className="gugus-showcase-head">
          <div>
            <h2>Gugus NFL Camp 2026</h2>
            <p>Lima gugus, lima gelar pemimpin adat Nusantara, lima isu strategis.</p>
          </div>
          <Link className="button button-sm" href={gugusPath}>
            Kenali semua gugus <span aria-hidden="true">→</span>
          </Link>
        </div>

        <ul className="gugus-showcase" aria-label="Daftar gugus NFL Camp 2026">
          {gugusList.map((g, i) => (
            <m.li
              key={g.slug}
              data-m=""
              className={`gugus-tile tone-${g.tone}`}
              style={{ '--tilt': `${i % 2 ? 1.2 : -1.2}deg` } as CSSProperties}
              initial={{ opacity: 0, y: 34, rotate: i % 2 ? 3 : -3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.12 + i * 0.08, type: 'spring', stiffness: 120, damping: 15 }}
            >
              <Link href={`${gugusPath}#${g.slug}`} aria-label={`Gugus ${g.name}, isu ${g.issue}`}>
                <span className="gugus-tile-media">
                  <Image src={g.banner} alt="" fill sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 420px" />
                </span>
                <span className="gugus-tile-foot">
                  <span className="gugus-tile-no" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="gugus-tile-text">
                    <strong>{g.name}</strong>
                    <span>Isu {g.issue}</span>
                  </span>
                  <span className="gugus-tile-go" aria-hidden="true">
                    →
                  </span>
                </span>
              </Link>
            </m.li>
          ))}
        </ul>

        <section className="activity-schedule" aria-labelledby="activityScheduleTitle">
          <div className="activity-schedule-head">
            <h2 id="activityScheduleTitle" className="h2">
              Kegiatan
            </h2>
            <p>Informasi lengkap mengenai jadwal, susunan acara, dan lokasi.</p>
          </div>

          <ul className="activity-day-grid" aria-label="Aktivitas selama lima hari">
            {activityDays.map(({ day, date, image }) => (
              <li className="activity-day-card card" key={day}>
                <div className="activity-day-media">
                  <Image
                    src={image}
                    alt={`Dokumentasi kegiatan Hari ke-${day}`}
                    fill
                    sizes="(max-width: 760px) 92vw, (max-width: 960px) 46vw, 380px"
                  />
                </div>
                <div className="activity-day-caption">
                  <p>
                    <strong>Hari ke-{day}</strong>
                    <span>{date}</span>
                  </p>
                  <Link
                    className="activity-day-arrow"
                    href={`/aktivitas/agenda/hari-${day}`}
                    aria-label={`Lihat agenda kegiatan Hari ke-${day}, ${date}`}
                  >
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="activity-committee" aria-labelledby="activityCommitteeTitle">
          <Link className="activity-committee-link card" href={committeePath}>
            <span className="activity-committee-media">
              <Image
                src="/aktivitas/panitia-nfl-2026.jpeg"
                alt="Foto bersama panitia NFL 2026"
                fill
                sizes="(max-width: 760px) 92vw, (max-width: 1100px) 46vw, 430px"
              />
            </span>
            <span className="activity-committee-info">
              <span className="activity-committee-copy">
                <h2 id="activityCommitteeTitle">Panitia NFL 2026</h2>
                <span>Orang-orang di balik kemeriahan NFL 2026</span>
              </span>
              <span className="activity-committee-cta" aria-hidden="true">
                <span className="activity-committee-arrow">→</span>
              </span>
            </span>
          </Link>
        </section>
      </div>
    </section>
  );
}
