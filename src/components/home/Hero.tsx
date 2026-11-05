import Link from 'next/link';
import type { CSSProperties } from 'react';
import { registerHref } from '@/content/site';

const LINES = ['NUSANTARA', 'FUTURE', 'LEADER'];

export function Hero() {
  return (
    <section className="hero" aria-labelledby="heroTitle" data-hero="">
      <div className="hero-side hero-side-left" aria-hidden="true">
        <span></span>
        <i></i>
      </div>
      <div className="hero-side hero-side-right" aria-hidden="true">
        <span></span>
        <i></i>
      </div>
      <div className="hero-ring ring-one" aria-hidden="true"></div>
      <div className="hero-ring ring-two" aria-hidden="true"></div>

      {/* Pohon dan gunungan: ilustrasi dekoratif vektor agar tetap tajam di semua ukuran. */}
      <svg className="hero-tree" viewBox="0 0 440 430" role="presentation" aria-hidden="true">
        <path d="M214 410c-14-63-5-111 20-155 17-30 12-67 2-96 28 28 43 59 40 91 25-28 41-59 38-97 27 42 29 86 8 126-17 33-26 77-16 131Z" fill="#9b4f18" />
        <path d="M228 412c-5-59 18-103 45-133 16-18 21-43 13-72 28 27 40 58 30 91-9 29-8 69 0 114Z" fill="#b96522" />
        <g fill="#08743d" stroke="#06492f" strokeWidth="5">
          <ellipse cx="115" cy="156" rx="68" ry="54" />
          <ellipse cx="177" cy="117" rx="77" ry="62" />
          <ellipse cx="249" cy="124" rx="77" ry="67" />
          <ellipse cx="317" cy="169" rx="67" ry="55" />
          <ellipse cx="203" cy="182" rx="104" ry="71" />
          <ellipse cx="275" cy="203" rx="69" ry="49" />
        </g>
        <g fill="none" stroke="#eab73f" strokeWidth="8" strokeLinecap="round">
          <path d="M79 151q18-24 38 0M145 94q18-24 38 0M221 91q18-24 38 0M288 151q18-24 38 0M175 189q17-20 34 0M244 211q15-17 30 0" />
        </g>
        <path d="M175 244q22-26 44 0M239 252q17-19 34 0" fill="none" stroke="#063e2c" strokeWidth="6" strokeLinecap="round" />
      </svg>

      <svg className="hero-gunungan" viewBox="0 0 300 470" role="presentation" aria-hidden="true">
        <path d="M150 10 268 218 238 446H62L32 218Z" fill="#0b603e" stroke="#e5b63d" strokeWidth="10" />
        <path d="M150 45 238 220 215 416H85L62 220Z" fill="none" stroke="#f2d47e" strokeWidth="5" />
        <path d="M150 79 209 221 190 385H110L91 221Z" fill="none" stroke="#e8b841" strokeWidth="5" />
        <path d="M150 112c-31 38-35 74-5 101-42 22-53 58-21 88-19 28-12 55 26 75 38-20 45-47 26-75 32-30 21-66-21-88 30-27 26-63-5-101Z" fill="#e8b841" />
        <path d="M150 145c-17 25-18 47 0 64 18-17 17-39 0-64ZM150 250c-25 18-25 43 0 58 25-15 25-40 0-58Z" fill="#07543b" />
        <circle cx="150" cy="350" r="17" fill="#07543b" />
        <path d="M150 18v-9M32 218H12m256 0h20" stroke="#f2d47e" strokeWidth="7" strokeLinecap="round" />
      </svg>

      <div className="hero-content">
        <p className="eyebrow hero-eyebrow">
          <span></span> Program Kepemimpinan Nasional · 2026 <span></span>
        </p>
        <h1 id="heroTitle" className="hero-title">
          {LINES.map((word, i) => (
            <span className="hero-line" key={word}>
              <span className="hero-word" style={{ '--i': i } as CSSProperties}>
                {word}
              </span>
            </span>
          ))}
        </h1>
        <p className="hero-subtitle">Berakar pada daerah, bergerak untuk Indonesia.</p>
        <div className="hero-actions">
          <Link className="button button-gold" href="/#tentang">
            Jelajahi NFL <span aria-hidden="true">↓</span>
          </Link>
          <Link className="button button-outline" href={registerHref}>
            Daftar Sekarang <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
      <div className="hero-bottom-ornament" aria-hidden="true"></div>
    </section>
  );
}
