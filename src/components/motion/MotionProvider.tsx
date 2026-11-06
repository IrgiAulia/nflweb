'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';

/**
 * Lapisan animasi situs publik memakai pustaka Motion (motion.dev, dulu Framer Motion).
 * - LazyMotion + domAnimation: hanya fitur animasi DOM yang dimuat (bundel kecil); komponen memakai `m.*`, bukan `motion.*`.
 * - reducedMotion="user": gerak transform/layout otomatis mati bila pengguna memilih "kurangi gerakan".
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
