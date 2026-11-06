import Image from 'next/image';
import Link from 'next/link';
import { SplitText } from '@/components/SplitText';
import { programFacts, programPath, registerHref, site } from '@/content/site';
import type { RegistrationState } from '@/lib/status';

/** Featured Program — padanan bagian "Featured Program: NSLC 2026" pada iflhub.web.id. */
export function ProgramFeature({ state }: { state: RegistrationState }) {
  return (
    <section className="section program-section" id="program">
      <div className="program-pattern" aria-hidden="true"></div>
      <div className="section-container program-layout">
        <figure className="program-media clip-reveal" data-clip="">
          <div className="program-frame" data-parallax="0.07">
            <Image src="/gambar-2.jpeg" alt="Suasana kegiatan NFL — foto ilustrasi" fill sizes="(max-width: 760px) 100vw, 560px" />
            <span className="program-badge">NFL CAMP · 2026</span>
          </div>
        </figure>
        <div className="program-copy reveal">
          <p className="section-kicker light-kicker">Featured Program</p>
          <SplitText parts={[{ text: 'NFL ' }, { text: 'CAMP 2026', em: true }]} />
          <p className="program-lead">{site.tagline}</p>
          <p className="program-desc">
            Rangkaian utama NFL yang mempertemukan 100 ketua organisasi pelajar SMA/sederajat dari berbagai daerah untuk belajar, berdiskusi, dan membangun jejaring selama lima hari.
          </p>
          <dl className="program-facts">
            <div>
              <dt>Waktu</dt>
              <dd>
                {programFacts.date}
                <small>{programFacts.dateNote}</small>
              </dd>
            </div>
            <div>
              <dt>Tempat</dt>
              <dd>
                {programFacts.venue}
                <small>{programFacts.format}</small>
              </dd>
            </div>
            <div>
              <dt>Peserta</dt>
              <dd>
                {programFacts.audience}
                <small>{programFacts.audienceNote}</small>
              </dd>
            </div>
          </dl>
          <div className="program-actions">
            <Link className="button button-gold" href={programPath}>
              Jelajahi Program <span aria-hidden="true">→</span>
            </Link>
            <Link className={`button button-outline status-pill${state.open ? '' : ' is-closed'}`} href={registerHref}>
              <i aria-hidden="true"></i> Status Pendaftaran: {state.open ? 'Dibuka' : 'Ditutup'}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
