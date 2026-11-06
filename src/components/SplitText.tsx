'use client';

import { m, type Variants } from 'motion/react';
import type { ElementType } from 'react';
import { EASE } from '@/components/motion/Reveal';

export type SplitPart = { text: string; em?: boolean };

const TAGS = { h1: m.h1, h2: m.h2, h3: m.h3 } as const;

const container = (delay: number): Variants => ({ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: delay } } });
const word: Variants = { hidden: { y: '115%', rotate: 3 }, show: { y: 0, rotate: 0, transition: { duration: 0.95, ease: EASE } } };

/**
 * Judul yang dipecah per kata: tiap kata naik dari balik mask saat masuk viewport (Motion).
 * Teks lengkap tersedia untuk pembaca layar lewat .sr-only; versi terpecah disembunyikan dari aksesibilitas.
 * `\n` pada teks menjadi <br>.
 */
export function SplitText({ as = 'h2', parts, className, id, delay = 0 }: { as?: ElementType; parts: SplitPart[]; className?: string; id?: string; delay?: number }) {
  const Comp = (TAGS[as as keyof typeof TAGS] ?? m.h2) as typeof m.h2;
  const full = parts.map((p) => p.text).join('').replace(/\n/g, ' ');

  const render = (text: string, key: string) =>
    text.split('\n').flatMap((line, li) => {
      const nodes: React.ReactNode[] = [];
      if (li > 0) nodes.push(<br key={`${key}-br-${li}`} />);
      line.split(/(\s+)/).forEach((tok, ti) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) nodes.push(' ');
        else {
          nodes.push(
            <span className="split-word" key={`${key}-${li}-${ti}`}>
              <m.span className="split-inner" variants={word}>
                {tok}
              </m.span>
            </span>,
          );
        }
      });
      return nodes;
    });

  return (
    <Comp id={id} className={className} variants={container(delay / 1000)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '0px 0px -10% 0px' }} data-m="">
      <span className="sr-only">{full}</span>
      <span aria-hidden="true">
        {parts.map((p, i) => (p.em ? <em key={i}>{render(p.text, `p${i}`)}</em> : <span key={i}>{render(p.text, `p${i}`)}</span>))}
      </span>
    </Comp>
  );
}
