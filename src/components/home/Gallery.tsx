'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';

interface Photo {
  src: string;
  alt: string;
  caption: string;
}

/** Carousel dokumentasi: otomatis berganti, bisa dikontrol manual, berhenti saat hover/fokus atau reduced-motion. */
export function Gallery({ photos }: { photos: Photo[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const timer = useRef<number | null>(null);
  const total = photos.length;

  const go = useCallback((i: number) => setIndex(((i % total) + total) % total), [total]);

  useEffect(() => {
    if (paused || total < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer.current = window.setInterval(() => setIndex((i) => (i + 1) % total), 5500);
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [paused, total, index]);

  if (!total) return null;
  const photo = photos[index];
  const pad = (n: number) => String(n).padStart(2, '0');

  return (
    <div className="gallery-wrap reveal" role="region" aria-roledescription="carousel" aria-label="Dokumentasi kegiatan NFL">
      <div
        className="gallery-stage"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {photos.map((p, i) => (
          <Image
            key={p.src}
            src={p.src}
            alt={p.alt}
            fill
            sizes="(max-width: 760px) 100vw, 1130px"
            priority={i === 0}
            style={{ opacity: i === index ? 1 : 0, position: 'absolute' }}
            aria-hidden={i !== index}
          />
        ))}
        <div className="gallery-overlay"></div>
        <div className="gallery-caption" aria-live="polite">
          <span>
            {pad(index + 1)} / {pad(total)}
          </span>
          <strong>{photo.caption}</strong>
        </div>
      </div>
      <div className="gallery-controls">
        <span className="gallery-note"></span>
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
    </div>
  );
}
