import Image from 'next/image';
import Link from 'next/link';
import { Parallax } from '@/components/motion/Parallax';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { RegistrationPill } from '@/components/register/RegistrationPill';
import { programFacts, programPath, site } from '@/content/site';

/** Featured Program — padanan bagian "Featured Program: NSLC 2026" pada iflhub.web.id. */
export function ProgramFeature() {
  return (
    <section className="section program-section" id="program">
      <div className="section-container">
        <Reveal className="card program-card" y={36}>
          <figure className="program-media">
            <div className="program-frame">
              <Parallax distance={30}>
                <Image src="/gambar-2.jpeg" alt="Suasana kegiatan NFL — foto ilustrasi" fill sizes="(max-width: 900px) 100vw, 560px" />
              </Parallax>
              <span className="program-badge">NFL Camp · 2026</span>
            </div>
          </figure>
          <div className="program-copy">
            <p className="section-kicker">Program unggulan</p>
            <SplitText className="h2" parts={[{ text: 'NFL ' }, { text: 'Camp 2026', em: true }]} />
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
              <Link className="button" href={programPath}>
                Jelajahi Program <span aria-hidden="true">→</span>
              </Link>
              <RegistrationPill />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
