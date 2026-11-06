'use client';

import { animate, m, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

/** Angka yang menghitung naik saat terlihat. HTML awal memuat angka akhir, jadi tetap benar tanpa JS. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' });
  const reduce = useReducedMotion();
  const count = useMotionValue(value);
  const rounded = useTransform(count, (v) => Math.round(v));

  useEffect(() => {
    if (reduce) return;
    if (!inView) {
      count.set(0);
      return;
    }
    const controls = animate(count, value, { duration: 1.4, ease: [0.22, 1, 0.36, 1] });
    return () => controls.stop();
  }, [inView, reduce, value, count]);

  return (
    <m.span ref={ref} className={className}>
      {rounded}
    </m.span>
  );
}
