'use client';

import { Reveal } from '@/components/motion/Reveal';
import { RegistrationForm } from '@/components/register/RegistrationForm';
import { SplitText } from '@/components/SplitText';
import { paymentInfo, site } from '@/content/site';
import { useRegistrationState } from '@/lib/client/registration-state';

export function RegistrationSection() {
  const state = useRegistrationState();
  const loading = state.phase === 'loading';
  return (
    <section className="section register-section" id="register">
      <div className="section-container register-layout">
        <Reveal className="register-side">
          <SplitText className="h2" parts={[{ text: 'Daftar\n' }, { text: 'NFL 2026', em: true }]} />
          <div className={`status-card${state.open ? '' : ' is-closed'}`} role="status">
            <strong>{loading ? 'Memeriksa status pendaftaran…' : state.open ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}</strong>
            <span>
              {loading
                ? 'Mohon tunggu sebentar.'
                : state.phase === 'unknown'
                  ? 'Status terbaru belum dapat dimuat. Anda tetap bisa mengisi formulir; server akan memastikan pendaftaran masih dibuka.'
                  : state.open
                    ? state.deadlineLabel
                      ? `Batas akhir: ${state.deadlineLabel}`
                      : 'Batas akhir akan diumumkan panitia.'
                    : 'Terima kasih atas antusiasme Anda. Pantau pengumuman resmi di Instagram @nfl.ugm.'}
            </span>
          </div>
          <ol className="step-list">
            <li>
              <strong>Isi formulir</strong> dan lampirkan tautan video TikTok serta Google Drive pemberkasan.
            </li>
            <li>
              <strong>Bayar</strong> biaya pendaftaran {paymentInfo.fee} lalu <strong>unggah</strong> esai, CV, dan Motivation Letter (PDF), bukti media sosial, dan bukti pembayaran.
            </li>
            <li>
              <strong>Tunggu screening</strong> dan pengumuman dari panitia.
            </li>
          </ol>
          <p className="register-note">NFL terbuka untuk yang sedang menjabat maupun tidak sedang menjabat.</p>
          <p className="register-note">
            Sebelum mendaftar, mohon mencermati guidebook melalui tautan berikut:{' '}
            <a href="http://bit.ly/GuidebookNFL2026" target="_blank" rel="noopener noreferrer">
              http://bit.ly/GuidebookNFL2026
            </a>
          </p>
        </Reveal>

        {/* Pembungkus Reveal tetap sama di semua status agar animasi masuk tidak hilang saat isinya berganti. */}
        <Reveal className="register-main" delay={0.1}>
          {loading ? (
            <div className="form-card" aria-busy="true">
              <p className="draft-note">Memuat formulir…</p>
            </div>
          ) : state.open ? (
            <RegistrationForm whatsappGroupUrl={state.whatsappGroupUrl} />
          ) : (
            <div className="form-card is-closed">
              <h3>Pendaftaran Resmi Ditutup</h3>
              <p>Periode pendaftaran NFL 2026 telah berakhir. Panitia sedang meninjau berkas pendaftar dan hasil seleksi akan dikirim lewat email terdaftar.</p>
              <p>
                Pertanyaan mendesak? Hubungi panitia di <a href={`mailto:${site.email}`}>{site.email}</a>.
              </p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
