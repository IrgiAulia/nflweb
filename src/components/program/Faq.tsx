import { SplitText } from '@/components/SplitText';
import { faq } from '@/content/site';

export function Faq() {
  return (
    <section className="section faq-section" id="faq">
      <div className="section-container faq-layout">
        <div className="faq-heading reveal">
          <SplitText parts={[{ text: 'FREQUENTLY\nASKED ' }, { text: 'QUESTION', em: true }]} />
          <p>Jawaban dari pertanyaanmu seputar NFL.</p>
        </div>
        <div className="faq-list reveal">
          {faq.map((item) => (
            <details className="faq-item" open={item.open} key={item.q}>
              <summary>
                {item.q}
                <span aria-hidden="true">+</span>
              </summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
