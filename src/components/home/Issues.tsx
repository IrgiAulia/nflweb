import type { CSSProperties } from 'react';
import { SplitText } from '@/components/SplitText';
import { issues } from '@/content/site';

export function Issues() {
  return (
    <section className="section issues-section" id="isu">
      <div className="section-container">
        <div className="section-heading centered reveal">
          <SplitText parts={[{ text: 'ISU YANG ' }, { text: 'DIANGKAT', em: true }]} />
          <div className="heading-rule centered-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
        <div className="issue-grid">
          {issues.map((issue, i) => (
            <article className="issue-card clip-reveal" data-clip="" data-tilt="" key={issue.title} style={{ '--d': `${i * 90}ms` } as CSSProperties}>
              <div className="issue-symbol">{issue.symbol}</div>
              <h3>{issue.title}</h3>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
