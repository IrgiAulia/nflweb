'use client';

import { m, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';

/** Isi (mis. foto) bergeser pelan mengikuti scroll di dalam bingkai ber-overflow tersembunyi. */
export function Parallax({ children, className, distance = 36 }: { children: React.ReactNode; className?: string; distance?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [-distance, distance]);
  return (
    <div ref={ref} className={className}>
      <m.div style={{ y, scale: 1.14, position: 'absolute', inset: 0 }}>{children}</m.div>
    </div>
  );
}
