'use client';

import { useEffect, useRef } from 'react';
import { VerificationPanel } from '@/components/register/VerificationPanel';
import type { PendingVerification } from '@/lib/client/pending-verification';

interface Props {
  pending: PendingVerification;
  whatsappGroupUrl: string;
  onChange: (next: PendingVerification) => void;
  onVerified: () => void;
  onForget: () => void;
  onClose: () => void;
}

/** Modal "Pendaftaran Berhasil" memakai <dialog> native (focus trap, Esc, dan backdrop gratis). */
export function SuccessDialog({ pending, whatsappGroupUrl, onChange, onVerified, onForget, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (dlg && !dlg.open) dlg.showModal();
    return () => {
      if (dlg?.open) dlg.close();
    };
  }, []);

  return (
    <dialog ref={ref} className="success-dialog" aria-labelledby="successTitle" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="success-head">
        <h3 id="successTitle">Aplikasi Anda Telah Diterima</h3>
      </div>
      <div className="success-body">
        <p className="success-id">ID: {pending.id}</p>
        <p>Terima kasih telah mendaftar Nusantara Future Leaders 2026. Berkas Anda sudah masuk ke sistem dan akan ditinjau panitia setelah email diverifikasi.</p>
        <ol className="success-steps">
          <li>
            <strong>Verifikasi email Anda</strong>
            {pending.receipt ? (
              <VerificationPanel pending={pending} onChange={onChange} onVerified={onVerified} onForget={onForget} />
            ) : (
              <p>
                {pending.emailSent
                  ? `Buka email ${pending.email} dan tekan tombol Verifikasi Email. Cek folder spam bila belum terlihat.`
                  : 'Email verifikasi belum berhasil dikirim otomatis. Pendaftaran Anda tetap tersimpan; panitia akan mengirim ulang.'}
              </p>
            )}
          </li>
          <li>
            <strong>Simpan ID pendaftaran</strong> ini untuk menanyakan status kepada panitia.
          </li>
          {whatsappGroupUrl && (
            <li>
              <strong>Gabung grup WhatsApp resmi</strong> untuk menerima pengumuman:{' '}
              <a href={whatsappGroupUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand)', fontWeight: 600 }}>
                buka grup ↗
              </a>
            </li>
          )}
        </ol>
        <button className="button" type="button" onClick={() => ref.current?.close()}>
          Tutup
        </button>
      </div>
    </dialog>
  );
}
