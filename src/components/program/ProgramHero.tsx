'use client';

import Link from 'next/link';
import { m, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { EASE, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { programFacts } from '@/content/site';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

const TITLE = ['NFL Camp', '2026'];
const ORNAMENTS = [
  { name: 'gunungan', tone: 'gold', size: 82, x: '5%', y: '18%', rotate: -8, opacity: 0.76, hideSm: true },
  { name: 'kitiran', tone: 'cream', size: 48, x: '91%', y: '32%', rotate: 12, opacity: 0.68, hideSm: true },
  { name: 'kembang-kecil', tone: 'gold', size: 34, x: '88%', y: '78%', rotate: -12, opacity: 0.5, hideSm: true },
] satisfies readonly FloatSpec[];

export function ProgramHero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 40]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.2]);
  const fade = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, delay, ease: EASE } });

  const cards = [
    { label: 'Tanggal', value: programFacts.date, note: programFacts.dateNote },
    { label: 'Format', value: programFacts.format, note: 'Rangkaian Pre Camp, Camp, Pasca Camp' },
    { label: 'Tempat', value: programFacts.venue, note: 'Lokasi pelaksanaan NFL Camp' },
    { label: 'Sasaran Peserta', value: programFacts.audience, note: programFacts.audienceNote },
  ];
  return (
    <section ref={ref} className="program-hero" aria-labelledby="programTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      <div className="section-container program-hero-inner">
        <m.div style={{ y, opacity }}>
          <h1 id="programTitle" className="program-title">
            {TITLE.map((line, i) => (
              <span className="hero-line" key={line}>
                <m.span data-m="" className="hero-word" initial={{ y: '118%', rotate: 4 }} animate={{ y: 0, rotate: 0 }} transition={{ duration: 1.1, delay: 0.12 + i * 0.13, ease: EASE }}>
                  {line}
                </m.span>
              </span>
            ))}
          </h1>
          <m.p data-m="" className="program-sub" {...fade(0.5)}>
            Berakar pada daerah, bergerak untuk Indonesia.
          </m.p>
          <m.p data-m="" className="program-lead-text" {...fade(0.6)}>
            Program kepemimpinan nasional yang mempertemukan 100 ketua organisasi pelajar tingkat SMA/sederajat dari berbagai daerah untuk belajar, berdiskusi, dan membangun jejaring.
          </m.p>
          <m.div data-m="" className="hero-actions" {...fade(0.72)}>
            <Link className="button" href="#register">
              Status Pendaftaran <span aria-hidden="true">↓</span>
            </Link>
            <Link className="button button-outline" href="#agenda">
              Rangkaian Acara
            </Link>
          </m.div>
        </m.div>
        <Stagger as="dl" className="info-cards" delay={0.8}>
          {cards.map((c) => (
            <StaggerItem className="card info-card" key={c.label} lift>
              <dt>{c.label}</dt>
              <dd>
                {c.value}
                <small>{c.note}</small>
              </dd>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
