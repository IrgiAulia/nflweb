'use client';

import Link from 'next/link';
import { m } from 'motion/react';
import { EASE } from '@/components/motion/Reveal';
import { gugusList, gugusPath } from '@/content/site';

export function ActivitiesTop() {
  return (
    <section className="section activities-top" aria-labelledby="activitiesTitle">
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

        <m.article
          className="event-detail gugus-card"
          data-m=""
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.08, ease: EASE }}
        >
          <div className="gugus-card-head">
            <h2>Gugus NFL Camp 2026</h2>
            <Link className="gugus-arrow-btn" href={gugusPath} aria-label="Lihat detail Gugus NFL Camp 2026">
              <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="activity-chips" aria-label="Daftar nama gugus NFL Camp 2026">
            {gugusList.map((g) => (
              <Link key={g.slug} href={`${gugusPath}#${g.slug}`}>
                {g.name}
              </Link>
            ))}
          </div>
        </m.article>
      </div>
    </section>
  );
}
