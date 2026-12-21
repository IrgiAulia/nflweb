'use client';

import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, m, useInView, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { EASE } from '@/components/motion/Reveal';
import { heroSlides, registerHref, registrationClosed } from '@/content/site';
import { OrnamentLayer, type FloatSpec } from '@/components/Ornament';

const LINES = ['Nusantara', 'Future', 'Leaders'];
const SLIDE_MS = 6000;
const ORNAMENTS = [
  { name: 'mahkota', tone: 'gold', size: 68, x: '7%', y: '22%', rotate: -10, opacity: 0.82, hideSm: true },
  { name: 'kembang-kecil', tone: 'cream', size: 34, x: '88%', y: '68%', rotate: 12, opacity: 0.72, hideSm: true },
  { name: 'awan', tone: 'gold', size: 48, x: '3%', y: '78%', rotate: 8, opacity: 0.46, hideSm: true },
] satisfies readonly FloatSpec[];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref);
  const reduce = useReducedMotion();
  const [index, setIndex] = useState(0);

  // Slideshow berjalan otomatis tiap 6 detik (dilewati saat tab tersembunyi; berhenti bila pengguna minta gerak dikurangi).
  useEffect(() => {
    if (reduce || !isInView) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setIndex((i) => (i + 1) % heroSlides.length);
    }, SLIDE_MS);
    return () => window.clearInterval(id);
  }, [isInView, reduce]);

  // Konten memudar halus dan foto bergeser pelan saat scroll.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const photoY = useTransform(scrollYProgress, [0, 1], ['0%', '12%']);

  const fade = (delay: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.85, delay, ease: EASE } });
  const slide = heroSlides[index];

  return (
    <section ref={ref} className="hero" aria-labelledby="heroTitle">
      <OrnamentLayer specs={ORNAMENTS} />
      {/* Latar: slideshow foto dokumentasi (crossfade + zoom pelan), diredam oleh lapisan warna palet */}
      <m.div className="hero-slides" style={{ y: photoY }} aria-hidden="true">
        <AnimatePresence initial={false}>
          <m.div
            key={slide.src}
            className="hero-slide"
            initial={{ opacity: 0, scale: reduce ? 1 : 1.12 }}
            animate={{ opacity: 1, scale: reduce ? 1 : 1.02 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.4, ease: 'easeInOut' }, scale: { duration: SLIDE_MS / 1000 + 1.4, ease: 'linear' } }}
          >
            <Image src={slide.src} alt="" fill sizes="100vw" priority={index === 0} />
          </m.div>
        </AnimatePresence>
      </m.div>
      <div className="hero-scrim" aria-hidden="true" />

      <div className="hero-stage">
        <m.div className="hero-content" style={{ y: contentY, opacity: contentOpacity }}>
          <h1 id="heroTitle" className="hero-title">
            {LINES.map((word, i) => (
              <span className="hero-line" key={word}>
                <m.span
                  data-m=""
                  className="hero-word"
                  initial={{ y: '118%', rotate: 6 }}
                  animate={{ y: 0, rotate: 0 }}
                  transition={{ duration: 0.9, delay: 0.18 + i * 0.12, type: 'spring', stiffness: 120, damping: 14 }}
                >
                  {word}
                </m.span>
              </span>
            ))}
          </h1>
          <m.p data-m="" className="hero-subtitle" {...fade(0.6)}>
            Mengakar pada Budaya, Bergerak untuk Nusantara.
          </m.p>
          <m.div data-m="" className="hero-actions" {...fade(0.72)}>
            {!registrationClosed && (
              <Link className="button button-gold" href={registerHref}>
                Daftar Sekarang <span aria-hidden="true">↗</span>
              </Link>
            )}
            <Link className="button button-outline" href="/#tentang">
              <span aria-hidden="true">↓</span> Jelajahi NFL <span aria-hidden="true">↓</span>
            </Link>
          </m.div>
        </m.div>
      </div>
    </section>
  );
}
