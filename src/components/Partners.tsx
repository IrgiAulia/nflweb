import { partners } from '@/content/site';

/** "In Collaboration With" — padanan bagian kolaborasi pada iflhub.web.id. */
export function Partners() {
  return (
    <section className="partners-section" id="kolaborasi" aria-labelledby="partnersTitle">
      <div className="section-container reveal">
        <p className="section-kicker" id="partnersTitle">
          Diselenggarakan Bersama
        </p>
        <div className="partner-row">
          {partners.map((p) => (
            <span className="partner-tile" key={p}>
              <b aria-hidden="true">{p.split(' ').filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('')}</b>
              {p}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
