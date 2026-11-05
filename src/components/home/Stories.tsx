import type { CSSProperties } from 'react';
import { Gallery } from '@/components/home/Gallery';
import { SplitText } from '@/components/SplitText';
import { gallery, testimonials } from '@/content/site';

export function Stories() {
  return (
    <section className="section stories-section" id="cerita">
      <div className="section-container">
        <div className="section-heading stories-heading reveal">
          <SplitText parts={[{ text: 'CERITA PERJALANAN' }]} />
        </div>
        <Gallery photos={gallery} />

        <div className="testimonial-heading reveal">
          <h3>
            Kata mereka <em>tentang NFL</em>
          </h3>
        </div>
        <div className="testimonial-grid">
          {testimonials.map((t, i) => (
            <article className="testimonial-card clip-reveal" data-clip="" data-tilt="" key={t.name} style={{ '--d': `${i * 110}ms` } as CSSProperties}>
              <div className="testimonial-top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.photo} alt={`Foto placeholder ${t.name}`} width={55} height={55} loading="lazy" />
                <div>
                  <strong>{t.name}</strong>
                  <span>{t.role}</span>
                </div>
              </div>
              <div className="quote-mark" aria-hidden="true">
                “
              </div>
              <blockquote>{t.quote}</blockquote>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
