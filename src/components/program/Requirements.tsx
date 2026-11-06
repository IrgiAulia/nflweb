import { SplitText } from '@/components/SplitText';
import { documents, requirements } from '@/content/site';

export function Requirements() {
  return (
    <section className="section requirements-section" id="syarat">
      <div className="section-container">
        <div className="section-heading centered reveal">
          <p className="section-kicker">Sebelum Mendaftar</p>
          <SplitText parts={[{ text: 'PERSYARATAN & ' }, { text: 'BERKAS', em: true }]} />
          <div className="heading-rule centered-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
        <div className="req-grid">
          <div className="req-card reveal">
            <h3>Persyaratan Peserta</h3>
            <ul className="req-list">
              {requirements.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </div>
          <div className="req-card reveal">
            <h3>Berkas Pendaftaran</h3>
            <ul className="req-list">
              {documents.map((d) => (
                <li key={d.title}>
                  <strong>{d.title}</strong>
                  {d.text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
