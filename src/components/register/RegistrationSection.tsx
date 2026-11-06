import { RegistrationForm } from '@/components/register/RegistrationForm';
import { SplitText } from '@/components/SplitText';
import { site } from '@/content/site';
import type { RegistrationState } from '@/lib/status';

export function RegistrationSection({ state }: { state: RegistrationState }) {
  return (
    <section className="section register-section" id="register">
      <div className="section-container register-layout">
        <div className="register-side reveal">
          <p className="section-kicker">Status Pendaftaran</p>
          <SplitText parts={[{ text: 'DAFTAR\n' }, { text: 'NFL 2026', em: true }]} />
          <div className="heading-rule">
            <span></span>
            <span></span>
            <span></span>
          </div>
          <div className={`status-card${state.open ? '' : ' is-closed'}`} role="status">
            <strong>{state.open ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}</strong>
            <span>
              {state.open
                ? state.deadlineLabel
                  ? `Batas akhir: ${state.deadlineLabel}`
                  : 'Batas akhir akan diumumkan panitia.'
                : 'Terima kasih atas antusiasme Anda. Pantau pengumuman resmi di Instagram @nfl.ugm.'}
            </span>
          </div>
          <ol className="step-list">
            <li>
              <strong>Isi formulir</strong> dan tulis esai motivasi 450–800 kata.
            </li>
            <li>
              <strong>Unggah</strong> CV (PDF) dan bukti twibbon.
            </li>
            <li>
              <strong>Verifikasi email</strong> lewat tautan yang kami kirim otomatis.
            </li>
            <li>
              <strong>Tunggu screening</strong> dan pengumuman dari panitia.
            </li>
          </ol>
        </div>

        {state.open ? (
          <RegistrationForm whatsappGroupUrl={state.whatsappGroupUrl} />
        ) : (
          <div className="form-card is-closed reveal">
            <h3>Pendaftaran Resmi Ditutup</h3>
            <p>Periode pendaftaran NFL 2026 telah berakhir. Panitia sedang meninjau berkas pendaftar dan hasil seleksi akan dikirim lewat email terdaftar.</p>
            <p>
              Pertanyaan mendesak? Hubungi panitia di <a href={`mailto:${site.email}`}>{site.email}</a>.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
