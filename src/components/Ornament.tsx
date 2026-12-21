'use client';

import { m, useMotionValue, useReducedMotion, useTransform, type MotionStyle, type MotionValue } from 'motion/react';
import type { CSSProperties } from 'react';

/**
 * Ornamen dekoratif dari Figma "NFL - RESMI" (bagian ELEMEN, versi non-pixel). Berkas SVG satu warna di
 * public/ornaments/ dipakai sebagai CSS mask sehingga warnanya bebas diambil dari palet (--c).
 */
export type OrnamentName =
  | 'awan' | 'bintang' | 'bunga' | 'gunungan' | 'kawung' | 'kembang' | 'kembang-kecil' | 'kitir' | 'kitiran' | 'mahkota'
  | 'matahari' | 'ombak' | 'ombak-besar' | 'percik' | 'permata' | 'pusaran' | 'sulur' | 'sulur-ganda' | 'tunas' | 'ukel';

export type OrnamentTone = 'gold' | 'magenta' | 'navy' | 'forest' | 'orange' | 'cream' | 'pink';

type Props = {
  name: OrnamentName;
  tone?: OrnamentTone;
  /** Lebar dalam px (tinggi mengikuti, ornamen di-contain). */
  size: number;
  className?: string;
  style?: CSSProperties;
};

const toneVar = (tone: OrnamentTone) => `var(--${tone === 'pink' ? 'pink-light' : tone})`;

export function Ornament({ name, tone = 'gold', size, className = '', style }: Props) {
  return (
    <span
      aria-hidden="true"
      className={`ornament ${className}`}
      style={{ '--orn': `url(/ornaments/${name}.svg)`, '--c': toneVar(tone), width: size, height: size, ...style } as CSSProperties}
    />
  );
}

export type FloatSpec = {
  name: OrnamentName;
  tone: OrnamentTone;
  size: number;
  /** Posisi dalam % dari wadah relatif terdekat. */
  x: string;
  y: string;
  rotate?: number;
  opacity?: number;
  /** Seberapa jauh ikut kursor (0 = diam). */
  depth?: number;
  /** Putaran pelan terus-menerus (derajat per siklus); 0 = goyang saja. */
  spin?: number;
  hideSm?: boolean;
};

/** Ornamen melayang: muncul memantul, mengapung naik-turun, dan opsional ikut kursor (mx/my -1..1). */
export function FloatingOrnament({ spec, index, mx, my, immediate = false }: { spec: FloatSpec; index: number; mx?: MotionValue<number>; my?: MotionValue<number>; immediate?: boolean }) {
  const reduce = useReducedMotion();
  const depth = spec.depth ?? 0;
  const zero = useMotionValue(0);
  const tx = useTransform(mx ?? zero, (v) => v * depth);
  const ty = useTransform(my ?? zero, (v) => v * depth);
  const spin = spec.spin ?? 0;
  const opacity = spec.opacity ?? 1;
  return (
    <m.div
      data-m=""
      className={`orn-float${spec.hideSm ? ' is-hide-sm' : ''}`}
      style={{ left: spec.x, top: spec.y, x: tx, y: ty } as MotionStyle}
      initial={{ opacity: 0, scale: 0.4, rotate: (spec.rotate ?? 0) - 40 }}
      {...(immediate
        ? { animate: { opacity, scale: 1, rotate: spec.rotate ?? 0 } }
        : { whileInView: { opacity, scale: 1, rotate: spec.rotate ?? 0 }, viewport: { once: true, margin: '-40px' } })}
      transition={{ delay: 0.15 + index * 0.08, type: 'spring', stiffness: 140, damping: 11 }}
    >
      <m.div
        initial={{ y: 0, rotate: 0 }}
        whileInView={reduce ? undefined : spin ? { rotate: [0, spin] } : { y: [0, -10, 0], rotate: [0, 6, 0] }}
        viewport={{ once: false, margin: '-40px' }}
        transition={spin ? { duration: 40, repeat: Infinity, ease: 'linear' } : { duration: 4.5 + (index % 4) * 0.8, repeat: Infinity, ease: 'easeInOut', delay: index * 0.3 }}
      >
        <Ornament name={spec.name} tone={spec.tone} size={spec.size} />
      </m.div>
    </m.div>
  );
}

export function OrnamentLayer({ specs, immediate = false }: { specs: readonly FloatSpec[]; immediate?: boolean }) {
  return (
    <div className="orn-layer" aria-hidden="true">
      {specs.map((spec, index) => (
        <FloatingOrnament key={`${spec.name}-${index}`} spec={spec} index={index} immediate={immediate} />
      ))}
    </div>
  );
}
