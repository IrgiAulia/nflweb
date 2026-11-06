import { Gallery } from '@/components/home/Gallery';
import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { gallery } from '@/content/site';

export function Stories() {
  return (
    <section className="section stories-section" id="cerita">
      <div className="section-container">
        <div className="stories-heading">
          <Reveal>
            <p className="section-kicker">Dokumentasi</p>
            <SplitText className="h2" parts={[{ text: 'Cerita ' }, { text: 'perjalanan', em: true }]} />
          </Reveal>
          <Reveal as="p" delay={0.1}>
            Potongan momen dari kegiatan NFL: bertemu, berbagi cerita, dan tumbuh bersama.
          </Reveal>
        </div>
        <Gallery photos={gallery} />
      </div>
    </section>
  );
}
