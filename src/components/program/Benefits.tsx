import type { CSSProperties } from 'react';
import { SplitText } from '@/components/SplitText';
import { benefits } from '@/content/site';

export function Benefits() {
  return (
    <section className="benefits-section section" id="benefit">
      <div className="benefits-pattern" aria-hidden="true"></div>
      <div className="section-container benefits-layout">
        <div className="benefits-intro reveal">
          <SplitText parts={[{ text: 'BENEFIT\n' }, { text: 'EKSKLUSIF', em: true }]} />
        </div>
        <div className="benefits-content reveal">
          <div className="benefit-grid">
            {benefits.map((b, i) => (
              <div className="benefit-item clip-reveal" data-clip="" data-tilt="" key={b} style={{ '--d': `${i * 70}ms` } as CSSProperties}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                <strong>{b}</strong>
              </div>
            ))}
          </div>
          <div className="scholarship-card">
            <div className="scholarship-icon" aria-hidden="true">
              ✦
            </div>
            <div>
              <span>Kesempatan istimewa</span>
              <h3>BEASISWA UJIAN MASUK UGM</h3>
            </div>
            <span className="scholarship-spark" aria-hidden="true">
              ✳
            </span>
          </div>
        </div>
      </div>
      <div className="benefits-bottom-line" aria-hidden="true"></div>
    </section>
  );
}
