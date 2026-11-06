import { Deck, DeckCard } from '@/components/motion/Deck';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { dimensions } from '@/content/site';

/** Padanan "Empat Dimensi Kegiatan" — kartu bertumpuk (sticky) yang mengecil saat tertutup kartu berikutnya. */
export function Dimensions() {
  return (
    <section className="section deck-section" id="kegiatan">
      <div className="section-container deck-layout">
        <Reveal className="deck-intro">
          <p className="section-kicker">Struktur pembelajaran</p>
          <SplitText className="h2" parts={[{ text: 'Empat dimensi\n' }, { text: 'kegiatan', em: true }]} />
          <p>Delapan kegiatan NFL Camp dirangkai dalam empat dimensi agar belajar, berdiskusi, mengalami, dan merayakan berjalan seimbang.</p>
        </Reveal>
        <Deck className="deck" count={dimensions.length}>
          {dimensions.map((d, i) => (
            <DeckCard className="card deck-card" index={i} key={d.title}>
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
            </DeckCard>
          ))}
        </Deck>
      </div>
    </section>
  );
}
