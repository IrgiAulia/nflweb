import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { issues } from '@/content/site';

export function Issues() {
  return (
    <section className="section issues-section" id="isu">
      <div className="section-container">
        <Reveal className="section-heading">
          <p className="section-kicker">Fokus pembahasan</p>
          <SplitText className="h2" parts={[{ text: 'Isu yang ' }, { text: 'diangkat', em: true }]} />
          <p className="section-intro">Lima isu strategis yang menjadi bahan belajar, diskusi, dan gagasan peserta NFL.</p>
        </Reveal>
        <Stagger className="issue-grid">
          {issues.map((issue, i) => (
            <StaggerItem as="article" className="card issue-card" key={issue.title} lift>
              <div className="issue-symbol" aria-hidden="true">
                {issue.symbol}
              </div>
              <div>
                <small>{String(i + 1).padStart(2, '0')}</small>
                <h3>{issue.title}</h3>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
