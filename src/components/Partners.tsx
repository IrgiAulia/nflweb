import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { partners } from '@/content/site';

/** "In Collaboration With" — padanan bagian kolaborasi pada iflhub.web.id. */
export function Partners() {
  return (
    <section className="partners-section" id="kolaborasi" aria-labelledby="partnersTitle">
      <div className="section-container">
        <Reveal>
          <p className="section-kicker" id="partnersTitle">
            Diselenggarakan bersama
          </p>
        </Reveal>
        <Stagger className="partner-row">
          {partners.map((p) => (
            <StaggerItem as="p" className="partner-tile" key={p} style={{ margin: 0 }}>
              <b aria-hidden="true">{p.split(' ').filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')}</b>
              {p}
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
