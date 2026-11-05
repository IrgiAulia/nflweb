import Link from 'next/link';
import type { CSSProperties } from 'react';
import { programFacts } from '@/content/site';

const TITLE = ['NFL CAMP', '2026'];

export function ProgramHero() {
  const cards = [
    { label: 'Tanggal', value: programFacts.date, note: programFacts.dateNote },
    { label: 'Format', value: programFacts.format, note: 'Rangkaian Pre Camp, Camp, Pasca Camp' },
    { label: 'Tempat', value: programFacts.venue, note: 'Lokasi camp diumumkan panitia' },
    { label: 'Sasaran Peserta', value: programFacts.audience, note: programFacts.audienceNote },
  ];
  return (
    <section className="program-hero" aria-labelledby="programTitle" data-hero="">
      <div className="hero-pattern" aria-hidden="true"></div>
      <div className="section-container program-hero-inner">
        <p className="eyebrow hero-eyebrow">
          <span></span> Flagship Program · Nusantara Future Leaders <span></span>
        </p>
        <h1 id="programTitle" className="program-title">
          {TITLE.map((line, i) => (
            <span className="hero-line" key={line}>
              <span className="hero-word" style={{ '--i': i } as CSSProperties}>
                {line}
              </span>
            </span>
          ))}
        </h1>
        <p className="program-sub">Berakar pada daerah, bergerak untuk Indonesia.</p>
        <p className="program-lead-text">
          Program kepemimpinan nasional yang mempertemukan 100 ketua organisasi pelajar tingkat SMA/sederajat dari berbagai daerah untuk belajar, berdiskusi, dan membangun jejaring.
        </p>
        <div className="hero-actions">
          <Link className="button button-gold" href="#register">
            Status Pendaftaran <span aria-hidden="true">↓</span>
          </Link>
          <Link className="button button-outline" href="#agenda">
            Rangkaian Acara
          </Link>
        </div>
        <dl className="info-cards">
          {cards.map((c, i) => (
            <div className="info-card clip-reveal" data-clip="" key={c.label} style={{ '--d': `${300 + i * 90}ms` } as CSSProperties}>
              <dt>{c.label}</dt>
              <dd>
                {c.value}
                <small>{c.note}</small>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
