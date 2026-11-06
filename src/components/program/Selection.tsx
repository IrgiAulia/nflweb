import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { selectionSteps } from '@/content/site';

/** Padanan "Tahapan Seleksi / Timeline" pada iflhub.web.id. */
export function Selection() {
  return (
    <section className="section selection-section" id="seleksi">
      <div className="section-container">
        <Reveal className="section-heading">
          <p className="section-kicker">Tahapan seleksi</p>
          <SplitText className="h2" parts={[{ text: 'Timeline ' }, { text: 'NFL 2026', em: true }]} />
          <p className="section-intro">Rangkaian tanggal penting seleksi. Tanggal yang belum tertera akan diumumkan panitia lewat kanal resmi.</p>
        </Reveal>
        <Stagger as="ol" className="selection-steps">
          {selectionSteps.map((s) => (
            <StaggerItem as="li" className="card selection-step" key={s.step} lift>
              <div className="phase-marker">
                <span>{s.step}</span>
              </div>
              <h3>{s.title}</h3>
              <span className="selection-date">{s.date}</span>
              <p>{s.text}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
