'use client';

import Link from 'next/link';
import { m } from 'motion/react';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { registerHref } from '@/content/site';

export function CtaBand() {
  return (
    <section className="cta-wrap" id="pendaftaran">
      <Reveal className="cta-band" y={36}>
        {/* Dua gumpalan warna bergerak pelan di belakang teks */}
        <m.div className="cta-blob is-gold" aria-hidden="true" animate={{ x: [0, 60, 0], y: [0, 40, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
        <m.div className="cta-blob is-green" aria-hidden="true" animate={{ x: [0, -70, 0], y: [0, -30, 0] }} transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="cta-content">
          <p className="section-kicker">Pendaftaran</p>
          <SplitText parts={[{ text: 'Siap jadi bagian\ndari ' }, { text: 'NFL 2026?', em: true }]} />
          <p>Dari daerah, untuk Indonesia. Saatnya bertukar gagasan, memperluas jejaring, dan mengambil peran dalam perubahan.</p>
          <Link className="button button-light" href={registerHref}>
            Daftar Sekarang <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
