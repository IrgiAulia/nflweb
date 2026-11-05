import type { CSSProperties } from 'react';
import { SplitText } from '@/components/SplitText';
import { dimensions } from '@/content/site';

/** Padanan "Empat Dimensi Kegiatan" — kartu bertumpuk (sticky) yang mengecil saat tertutup kartu berikutnya. */
export function Dimensions() {
  return (
    <section className="section deck-section" id="kegiatan">
      <div className="section-container deck-layout">
        <div className="deck-intro">
          <p className="section-kicker">Struktur Pembelajaran</p>
          <SplitText parts={[{ text: 'EMPAT DIMENSI\n' }, { text: 'KEGIATAN', em: true }]} />
          <div className="heading-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p>Delapan kegiatan NFL Camp dirangkai dalam empat dimensi agar belajar, berdiskusi, mengalami, dan merayakan berjalan seimbang.</p>
        </div>
        <div className="deck" data-deck="">
          {dimensions.map((d, i) => (
            <article className="deck-card" data-deck-card="" key={d.title} style={{ '--i': i } as CSSProperties}>
              <span className="deck-number" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{d.title}</h3>
              <p>{d.text}</p>
              <div className="activity-chips">
                {d.items.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
