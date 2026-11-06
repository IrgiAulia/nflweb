import type { CSSProperties, ElementType } from 'react';

export type SplitPart = { text: string; em?: boolean };

/**
 * Judul yang dipecah per kata: tiap kata naik dari balik mask saat masuk viewport (diatur MotionRoot).
 * Teks lengkap tersedia untuk pembaca layar lewat .sr-only; versi terpecah disembunyikan dari aksesibilitas.
 * `\n` pada teks menjadi <br>.
 */
export function SplitText({ as: Tag = 'h2', parts, className, id, delay = 0 }: { as?: ElementType; parts: SplitPart[]; className?: string; id?: string; delay?: number }) {
  let n = 0;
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
              <span className="split-inner" style={{ '--i': n++ } as CSSProperties}>
                {tok}
              </span>
            </span>,
          );
        }
      });
      return nodes;
    });

  return (
    <Tag id={id} className={className} data-split="" style={delay ? ({ '--delay': `${delay}ms` } as CSSProperties) : undefined}>
      <span className="sr-only">{full}</span>
      <span aria-hidden="true">
        {parts.map((p, i) => (p.em ? <em key={i}>{render(p.text, `p${i}`)}</em> : <span key={i}>{render(p.text, `p${i}`)}</span>))}
      </span>
    </Tag>
  );
}
