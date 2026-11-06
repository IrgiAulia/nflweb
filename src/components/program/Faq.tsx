import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { faq } from '@/content/site';

export function Faq() {
  return (
    <section className="section faq-section" id="faq">
      <div className="section-container faq-layout">
        <Reveal className="faq-heading">
          <p className="section-kicker">FAQ</p>
          <SplitText className="h2" parts={[{ text: 'Frequently\nasked ' }, { text: 'question', em: true }]} />
          <p>Jawaban dari pertanyaanmu seputar NFL.</p>
        </Reveal>
        <Stagger className="faq-list" step={0.06}>
          {faq.map((item) => (
            <StaggerItem key={item.q}>
              <details className="faq-item" open={item.open}>
                <summary>
                  {item.q}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{item.a}</p>
              </details>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
