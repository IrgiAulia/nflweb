'use client';

import Link from 'next/link';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { registerHref } from '@/content/site';

export function CtaBand() {
  return (
    <section className="cta-wrap" id="pendaftaran">
      <Reveal className="cta-band" y={36}>
        <div className="cta-content">
          <p className="section-kicker">Pendaftaran</p>
          <SplitText parts={[{ text: 'Siap jadi bagian\ndari ' }, { text: 'NFL 2026?', em: true }]} />
          <p>Dari daerah, untuk Indonesia. Saatnya bertukar gagasan, memperluas jejaring, dan mengambil peran dalam perubahan.</p>
          <Link className="button button-gold" href={registerHref}>
            Daftar Sekarang <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
