import { Gallery } from '@/components/home/Gallery';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { gallery, testimonials } from '@/content/site';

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

        <Reveal className="testimonial-heading">
          <h3>
            Kata mereka <em>tentang NFL</em>
          </h3>
        </Reveal>
        <Stagger className="testimonial-grid">
          {testimonials.map((t) => (
            <StaggerItem as="article" className="card testimonial-card" key={t.name} lift>
              <div className="testimonial-top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.photo} alt={`Foto placeholder ${t.name}`} width={52} height={52} loading="lazy" />
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
              <div className="quote-mark" aria-hidden="true">
                “
              </div>
              <blockquote>{t.quote}</blockquote>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
