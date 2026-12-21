'use client';

import Image from 'next/image';
import { AnimatePresence, m, useInView, useReducedMotion, type PanInfo } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EASE, Reveal } from '@/components/motion/Reveal';
import { docLabel } from '@/content/site';

interface Photo {
  src: string;
  alt: string;
  caption: string;
}

/**
 * Carousel dokumentasi: otomatis berganti, bisa dikontrol manual (panah, titik, geser/drag),
 * berhenti saat hover/fokus atau reduced-motion.
 */
export function Gallery({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(stageRef, { margin: '100px' });
  const reduce = useReducedMotion();
  const total = photos.length;

  const go = useCallback((i: number) => setIndex(((i % total) + total) % total), [total]);

  useEffect(() => {
    if (paused || !isInView || reduce || total < 2) return;
    timer.current = window.setInterval(() => setIndex((i) => (i + 1) % total), 5500);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [paused, isInView, reduce, total, index]);

  if (!total) return null;
  const photo = photos[index];
  const pad = (n: number) => String(n).padStart(2, '0');

  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -500) go(index + 1);
    else if (info.offset.x > 60 || info.velocity.x > 500) go(index - 1);
  };

  return (
    <Reveal className="card gallery-wrap" role="region" aria-roledescription="carousel" aria-label={`Dokumentasi ${docLabel}`}>
      <m.div
        ref={stageRef}
        className="gallery-stage"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        dragSnapToOrigin
        onDragEnd={onDragEnd}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {photos.map((p, i) => (
          <m.div
            key={p.src}
            className="gallery-slide"
            animate={{ opacity: i === index ? 1 : 0, scale: i === index ? 1 : 1.05 }}
            transition={{ duration: 0.7, ease: EASE }}
            aria-hidden={i !== index}
          >
            <Image src={p.src} alt={p.alt} fill sizes="(max-width: 760px) 100vw, 1130px" priority={i === 0} draggable={false} />
          </m.div>
        ))}
        <div className="gallery-overlay"></div>
        <span className="photo-tag">{docLabel}</span>
        <div className="gallery-caption" aria-live="polite">
          <span>
            {pad(index + 1)} / {pad(total)}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <m.strong key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.25 }}>
              {photo.caption}
            </m.strong>
          </AnimatePresence>
        </div>
      </m.div>
      <div className="gallery-controls">
        <p className="gallery-note">Geser foto atau pakai panah untuk melihat lainnya</p>
        <div className="gallery-buttons">
          <button className="gallery-arrow" type="button" aria-label="Foto sebelumnya" onClick={() => go(index - 1)}>
            ←
          </button>
          <div className="gallery-dots">
            {photos.map((p, i) => (
              <button key={p.src} type="button" className="gallery-dot" aria-label={`Tampilkan foto ${i + 1}`} aria-current={i === index} onClick={() => go(i)} />
            ))}
          </div>
          <button className="gallery-arrow" type="button" aria-label="Foto berikutnya" onClick={() => go(index + 1)}>
            →
          </button>
        </div>
      </div>
    </Reveal>
  );
}
