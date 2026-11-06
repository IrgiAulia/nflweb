'use client';

import Image from 'next/image';
import Link from 'next/link';
import { m, useMotionValue, useScroll, useSpring, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import { useRef, type CSSProperties } from 'react';
import { CountUp } from '@/components/motion/CountUp';
import { EASE } from '@/components/motion/Reveal';
import { RegistrationPill } from '@/components/register/RegistrationPill';
import { registerHref } from '@/content/site';

const LINES = ['Nusantara', 'Future', 'Leader'];

type Tile =
  | { kind: 'photo'; src: string; x: string; y: string; w: number; r: number; depth: number; float: number; hideMd?: boolean }
  | { kind: 'stat'; value: number; label: string; tone: 'gold' | 'green'; x: string; y: string; w: number; r: number; depth: number; float: number; hideMd?: boolean };

/** Foto kecil (480×600) dari dokumentasi NFL + dua kartu angka. Posisi dalam % dari panggung hero. */
const TILES: Tile[] = [
  { kind: 'photo', src: '/hero/tile-1.jpg', x: '1%', y: '3%', w: 150, r: -6, depth: 16, float: 7 },
  { kind: 'photo', src: '/hero/tile-2.jpg', x: '12%', y: '40%', w: 128, r: 5, depth: 30, float: 9, hideMd: true },
  { kind: 'stat', value: 100, label: 'Ketua organisasi pelajar', tone: 'gold', x: '2%', y: '74%', w: 190, r: -3, depth: 22, float: 6 },
  { kind: 'photo', src: '/hero/tile-3.jpg', x: '85%', y: '5%', w: 140, r: 6, depth: 20, float: 8 },
  { kind: 'photo', src: '/hero/tile-4.jpg', x: '76%', y: '44%', w: 134, r: -5, depth: 32, float: 6, hideMd: true },
  { kind: 'stat', value: 5, label: 'Isu strategis untuk masa depan', tone: 'green', x: '81%', y: '76%', w: 190, r: 3, depth: 24, float: 8 },
];

function HeroTile({ tile, index, mx, my }: { tile: Tile; index: number; mx: MotionValue<number>; my: MotionValue<number> }) {
  const x = useTransform(mx, (v) => v * tile.depth);
  const y = useTransform(my, (v) => v * tile.depth);
  const vars = { '--x': tile.x, '--y': tile.y, '--w': `${tile.w}px`, '--r': `${tile.r}deg` } as CSSProperties;
  return (
    <m.div
      data-m=""
      className={`hero-tile${tile.kind === 'stat' ? ` is-stat${tile.tone === 'green' ? ' is-green' : ''}` : ''}${tile.hideMd ? ' is-hide-md' : ''}`}
      style={{ ...vars, x, y } as MotionStyle}
      initial={{ opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.55 + index * 0.09, type: 'spring', stiffness: 110, damping: 15 }}
    >
      <m.div
        className="tile-float"
        animate={{ y: [0, -tile.float, 0] }}
        transition={{ duration: 5 + index * 0.7, repeat: Infinity, ease: 'easeInOut', delay: index * 0.35 }}
      >
        <div className="tile-face">
          {tile.kind === 'photo' ? (
            <Image src={tile.src} alt="" width={480} height={600} sizes="150px" priority={index < 2} />
          ) : (
            <>
              <i aria-hidden="true"></i>
              <strong>
                <CountUp value={tile.value} />
                {tile.value >= 100 ? '+' : ''}
              </strong>
              <span className="tile-label">{tile.label}</span>
            </>
          )}
        </div>
      </m.div>
    </m.div>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);

  // Foto-foto mengikuti kursor dengan kedalaman berbeda (pegas), konten memudar halus saat scroll.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const mx = useSpring(px, { stiffness: 70, damping: 18, mass: 0.6 });
  const my = useSpring(py, { stiffness: 70, damping: 18, mass: 0.6 });
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 70]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  const fade = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, delay, ease: EASE } });

  return (
    <section ref={ref} className="hero" aria-labelledby="heroTitle">
      <div className="hero-glow" aria-hidden="true"></div>
      <div
        className="hero-stage"
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse') return;
          const r = e.currentTarget.getBoundingClientRect();
          px.set(((e.clientX - r.left) / r.width - 0.5) * 2);
          py.set(((e.clientY - r.top) / r.height - 0.5) * 2);
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
      >
        <div className="hero-tiles" aria-hidden="true">
          {TILES.map((tile, i) => (
            <HeroTile key={i} tile={tile} index={i} mx={mx} my={my} />
          ))}
        </div>

        <m.div className="hero-content" style={{ y: contentY, opacity: contentOpacity }}>
          <m.p data-m="" className="hero-chip" {...fade(0.05)}>
            <i aria-hidden="true"></i> Program Kepemimpinan Nasional · 2026
          </m.p>
          <h1 id="heroTitle" className="hero-title">
            {LINES.map((word, i) => (
              <span className="hero-line" key={word}>
                <m.span
                  data-m=""
                  className="hero-word"
                  initial={{ y: '118%', rotate: 4 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ duration: 1.1, delay: 0.12 + i * 0.13, ease: EASE }}
                >
                  {word}
                </m.span>
              </span>
            ))}
          </h1>
          <m.p data-m="" className="hero-subtitle" {...fade(0.6)}>
            Berakar pada daerah, bergerak untuk Indonesia.
          </m.p>
          <m.div data-m="" className="hero-actions" {...fade(0.72)}>
            <Link className="button" href={registerHref}>
              Daftar Sekarang <span aria-hidden="true">↗</span>
            </Link>
            <Link className="button button-outline" href="/#tentang">
              Jelajahi NFL <span aria-hidden="true">↓</span>
            </Link>
          </m.div>
          <m.div data-m="" className="hero-status" {...fade(0.84)}>
            <RegistrationPill />
          </m.div>
        </m.div>
      </div>
    </section>
  );
}
