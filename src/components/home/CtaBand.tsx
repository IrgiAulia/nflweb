import Link from 'next/link';
import { SplitText } from '@/components/SplitText';
import { registerHref } from '@/content/site';

export function CtaBand() {
  return (
    <section className="registration-section" id="pendaftaran">
      <div className="registration-pattern" aria-hidden="true"></div>
      <div className="registration-content reveal">
        <SplitText parts={[{ text: 'SIAP JADI BAGIAN\nDARI ' }, { text: 'NFL 2026?', em: true }]} />
        <p>Dari daerah, untuk Indonesia. Saatnya bertukar gagasan, memperluas jejaring, dan mengambil peran dalam perubahan.</p>
        <Link className="button button-dark" href={registerHref}>
          Daftar Sekarang <span aria-hidden="true">↗</span>
        </Link>
      </div>
      <div className="registration-orbit orbit-a" aria-hidden="true"></div>
      <div className="registration-orbit orbit-b" aria-hidden="true"></div>
    </section>
  );
}
