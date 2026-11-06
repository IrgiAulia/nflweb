'use client';

import { m, type HTMLMotionProps, type Variants } from 'motion/react';

export const EASE = [0.22, 1, 0.36, 1] as const;

const TAGS = { div: m.div, section: m.section, article: m.article, li: m.li, figure: m.figure, p: m.p, ul: m.ul, ol: m.ol, dl: m.dl } as const;
type Tag = keyof typeof TAGS;
type Base = Omit<HTMLMotionProps<'div'>, 'initial' | 'animate' | 'whileInView' | 'variants' | 'viewport'> & { as?: Tag };

const VIEWPORT = { once: true, margin: '0px 0px -8% 0px' } as const;

/**
 * Elemen yang naik + memudar saat masuk viewport. Atribut data-m dipakai CSS agar konten tetap
 * terlihat bila JavaScript mati (lihat globals.css).
 */
export function Reveal({ as = 'div', delay = 0, y = 24, children, ...rest }: Base & { delay?: number; y?: number }) {
  const Comp = TAGS[as] as typeof m.div;
  return (
    <Comp data-m="" initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }} viewport={VIEWPORT} transition={{ duration: 0.7, delay, ease: EASE }} {...rest}>
      {children}
    </Comp>
  );
}

/** Pembungkus grid: anak <StaggerItem> muncul berurutan saat grid masuk viewport. */
export function Stagger({ as = 'div', step = 0.08, delay = 0.05, children, ...rest }: Base & { step?: number; delay?: number }) {
  const Comp = TAGS[as] as typeof m.div;
  const variants: Variants = { hidden: {}, show: { transition: { staggerChildren: step, delayChildren: delay } } };
  return (
    <Comp data-m="" variants={variants} initial="hidden" whileInView="show" viewport={VIEWPORT} {...rest}>
      {children}
    </Comp>
  );
}

const ITEM: Variants = { hidden: { opacity: 0, y: 28 }, show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } } };

/** Anak dari <Stagger>. `lift` menambah efek terangkat saat hover (pegas) dan menekan saat disentuh. */
export function StaggerItem({ as = 'div', lift = false, children, ...rest }: Base & { lift?: boolean }) {
  const Comp = TAGS[as] as typeof m.div;
  return (
    <Comp
      data-m=""
      variants={ITEM}
      whileHover={lift ? { y: -6, transition: { type: 'spring', stiffness: 320, damping: 22 } } : undefined}
      whileTap={lift ? { scale: 0.985 } : undefined}
      {...rest}
    >
      {children}
    </Comp>
  );
}
