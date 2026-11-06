import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { benefits } from '@/content/site';

export function Benefits() {
  return (
    <section className="section" id="benefit">
      <Reveal className="benefits-panel" y={36}>
        <div className="benefits-layout">
          <div className="benefits-intro">
            <p className="section-kicker">Untuk peserta terpilih</p>
            <SplitText parts={[{ text: 'Benefit\n' }, { text: 'eksklusif', em: true }]} />
            <p>Semua kebutuhan selama camp ditanggung panitia, sehingga peserta fokus belajar dan berjejaring.</p>
          </div>
          <div className="benefits-content">
            <Stagger className="benefit-grid">
              {benefits.map((b, i) => (
                <StaggerItem className="benefit-item" key={b} lift>
                  <span>{String(i + 1).padStart(2, '0')}</span>
                  <strong>{b}</strong>
                </StaggerItem>
              ))}
            </Stagger>
            <Reveal className="scholarship-card" delay={0.2}>
              <div className="scholarship-icon" aria-hidden="true">
                ✦
              </div>
              <div>
                <span>Kesempatan istimewa</span>
                <h3>Beasiswa ujian masuk UGM</h3>
              </div>
              <span className="scholarship-spark" aria-hidden="true">
                ✳
              </span>
            </Reveal>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
