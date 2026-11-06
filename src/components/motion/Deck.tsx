'use client';

import { m, useScroll, useTransform, type MotionValue } from 'motion/react';
import { createContext, useContext, useRef, type CSSProperties } from 'react';

const DeckContext = createContext<{ progress: MotionValue<number>; count: number } | null>(null);

/** Kartu bertumpuk (sticky): tiap kartu mengecil & meredup sedikit saat kartu berikutnya menutupinya. */
export function Deck({ count, className, children }: { count: number; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 35%', 'end 85%'] });
  return (
    <DeckContext.Provider value={{ progress: scrollYProgress, count }}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </DeckContext.Provider>
  );
}

export function DeckCard({ index, className, children }: { index: number; className?: string; children: React.ReactNode }) {
  const ctx = useContext(DeckContext);
  if (!ctx) throw new Error('DeckCard harus berada di dalam <Deck>');
  const { progress, count } = ctx;
  const last = index === count - 1;
  const from = index / count;
  const to = Math.min(1, (index + 1.2) / count);
  const scale = useTransform(progress, last ? [0, 1] : [from, to], last ? [1, 1] : [1, 0.93]);
  const dim = useTransform(progress, last ? [0, 1] : [from, to], last ? ['brightness(1)', 'brightness(1)'] : ['brightness(1)', 'brightness(0.94)']);
  return (
    <m.article className={className} style={{ '--i': index, scale, filter: dim } as unknown as CSSProperties}>
      {children}
    </m.article>
  );
}
