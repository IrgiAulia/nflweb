import Link from 'next/link';
import { CountUp } from '@/components/motion/CountUp';
import { Reveal, Stagger, StaggerItem } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { stats } from '@/content/site';
import { FloatingOrnament, type FloatSpec } from '@/components/Ornament';

const ORNAMENTS: FloatSpec[] = [
  { name: 'gunungan', tone: 'forest', size: 84, x: '40%', y: '3%', rotate: -8, hideSm: true },
  { name: 'kembang', tone: 'magenta', size: 44, x: '93%', y: '4%', spin: 360 },
  { name: 'ombak', tone: 'gold', size: 90, x: '90%', y: '52%', rotate: 10, hideSm: true },
];

/** Gapura (pintu lengkung) bergradasi dari Figma bagian ELEMEN: hijau, emas, magenta. */
const GAPURA_TONES = ['forest', 'gold', 'magenta'] as const;

export function About() {
  return (
    <section className="section about-section" id="tentang">
      <div className="orn-layer" aria-hidden="true">
        {ORNAMENTS.map((o, i) => (
          <FloatingOrnament key={o.name} spec={o} index={i} immediate />
        ))}
      </div>
      <div className="section-container about-grid">
        <Reveal className="about-heading">
          <SplitText className="h2" parts={[{ text: 'Apa itu ' }, { text: 'NFL?', em: true }]} />
          <p className="about-tagline">
            Pemimpin muda yang
            <br />
            berakar dan bergerak.
          </p>
        </Reveal>
        <Reveal className="about-copy" delay={0.1}>
          <p>
            Nusantara Future Leaders (NFL) merupakan program pelatihan kepemimpinan nasional yang diselenggarakan oleh Serikat Mahasiswa UGM. NFL mempertemukan{' '}
            100 ketua organisasi pelajar tingkat SMA/sederajat dari berbagai daerah di Indonesia untuk belajar, berdiskusi, dan berjejaring.
          </p>
          <p>
            Melalui ruang kolaborasi dan eksplorasi isu strategis, NFL mendorong lahirnya pemimpin muda yang tetap berakar pada daerahnya, terbuka pada keberagaman, serta berani bergerak menghadirkan perubahan bagi bangsa.
          </p>
          <Link className="text-link" href="/nfl-2026#agenda">
            Kenali rangkaian acara <span aria-hidden="true">→</span>
          </Link>
        </Reveal>
        <Stagger className="about-stats" aria-label="Sekilas tentang NFL">
          {stats.map((s, i) => (
            <StaggerItem key={s.value} className={`gapura is-${GAPURA_TONES[i % GAPURA_TONES.length]}`} lift>
              <div className="gapura-inner">
                <strong>
                  <CountUp value={s.value} />
                  {s.value >= 100 ? '+' : ''}
                </strong>
                <span>
                  {s.label[0]}
                  <br />
                  {s.label[1]}
                </span>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
