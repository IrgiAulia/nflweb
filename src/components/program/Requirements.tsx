import { Reveal } from '@/components/motion/Reveal';
import { SplitText } from '@/components/SplitText';
import { documents, requirements } from '@/content/site';

export function Requirements() {
  return (
    <section className="section requirements-section" id="syarat">
      <div className="section-container">
        <Reveal className="section-heading">
          <p className="section-kicker">Sebelum mendaftar</p>
          <SplitText className="h2" parts={[{ text: 'Persyaratan & ' }, { text: 'berkas', em: true }]} />
        </Reveal>
        <div className="req-grid">
          <Reveal className="card req-card">
            <h3>Persyaratan Peserta</h3>
            <ul className="req-list">
              {requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal className="card req-card" delay={0.1}>
            <h3>Berkas Pendaftaran</h3>
            <ul className="req-list">
              {documents.map((d) => (
                <li key={d.title}>
                  <strong>{d.title}</strong>
                  {d.text}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
