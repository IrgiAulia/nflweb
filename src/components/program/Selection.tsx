import type { CSSProperties } from 'react';
import { SplitText } from '@/components/SplitText';
import { selectionSteps } from '@/content/site';

/** Padanan "Tahapan Seleksi / Timeline" pada iflhub.web.id. */
export function Selection() {
  return (
    <section className="section selection-section" id="seleksi">
      <div className="section-container">
        <div className="section-heading centered reveal">
          <p className="section-kicker">Tahapan Seleksi</p>
          <SplitText parts={[{ text: 'TIMELINE ' }, { text: 'NFL 2026', em: true }]} />
          <div className="heading-rule centered-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p className="section-intro">Rangkaian tanggal penting seleksi. Tanggal yang belum tertera akan diumumkan panitia lewat kanal resmi.</p>
        </div>
        <ol className="selection-steps">
          {selectionSteps.map((s, i) => (
            <li className="selection-step clip-reveal" data-clip="" key={s.step} style={{ '--d': `${i * 90}ms` } as CSSProperties}>
              <div className="phase-marker">
                <span>{s.step}</span>
              </div>
              <h3>{s.title}</h3>
              <span className="selection-date">{s.date}</span>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
