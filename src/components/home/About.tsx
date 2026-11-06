import Link from 'next/link';
import { CountUp } from '@/components/motion/CountUp';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { stats } from '@/content/site';

export function About() {
  return (
    <section className="section about-section" id="tentang">
      <div className="section-container about-grid">
        <Reveal className="about-heading">
          <p className="section-kicker">Tentang kami</p>
          <SplitText className="h2" parts={[{ text: 'Apa itu ' }, { text: 'NFL?', em: true }]} />
          <p className="about-tagline">
            Pemimpin muda yang
            <br />
            <strong>berakar dan bergerak.</strong>
          </p>
        </Reveal>
        <Reveal className="about-copy" delay={0.1}>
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
        </Reveal>
        <Stagger className="about-stats" aria-label="Sekilas tentang NFL">
          {stats.map((s) => (
            <StaggerItem key={s.value} className="card stat-card" lift>
              <strong>
                <CountUp value={s.value} />
                {s.value >= 100 ? '+' : ''}
              </strong>
              <span>
                {s.label[0]} {s.label[1]}
              </span>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
