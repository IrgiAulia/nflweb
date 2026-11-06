import Link from 'next/link';
import { SplitText } from '@/components/SplitText';
import { stats } from '@/content/site';

export function About() {
  return (
    <section className="section about-section" id="tentang">
      <div className="section-container about-grid">
        <div className="about-heading reveal">
          <SplitText parts={[{ text: 'APA ITU ' }, { text: 'NFL?', em: true }]} />
          <div className="heading-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <p className="about-tagline">
            Pemimpin muda yang
            <br />
            <strong>berakar dan bergerak.</strong>
          </p>
        </div>
        <div className="about-copy reveal">
          <p>
            Nusantara Future Leaders (NFL) merupakan program pelatihan kepemimpinan nasional yang diselenggarakan oleh Serikat Mahasiswa UGM. NFL mempertemukan{' '}
            <strong>100 ketua organisasi pelajar tingkat SMA/sederajat</strong> dari berbagai daerah di Indonesia untuk belajar, berdiskusi, dan membangun jejaring.
          </p>
          <p>
            Melalui ruang kolaborasi dan eksplorasi isu strategis, NFL mendorong lahirnya pemimpin muda yang tetap berakar pada daerahnya, terbuka pada keberagaman, serta berani bergerak menghadirkan perubahan bagi bangsa.
          </p>
          <Link className="text-link" href="/nfl-2026#agenda">
            Kenali rangkaian acara <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="about-stats reveal" aria-label="Sekilas tentang NFL">
          {stats.map((s, i) => (
            <div key={s.value} style={{ display: 'contents' }}>
              {i > 0 && <div className="stat-divider"></div>}
              <div className="stat-item">
                <strong data-count={s.value}>{s.value}</strong>
                <span>
                  {s.label[0]}
                  <br />
                  {s.label[1]}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
