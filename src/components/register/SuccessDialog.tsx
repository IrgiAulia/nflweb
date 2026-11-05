'use client';

import { useEffect, useRef } from 'react';

interface Props {
  data: { id: string; email: string; emailSent: boolean; whatsappGroupUrl: string };
  onClose: () => void;
}

/** Modal "Pendaftaran Berhasil" memakai <dialog> native (focus trap, Esc, dan backdrop gratis). */
export function SuccessDialog({ data, onClose }: Props) {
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
        <p className="section-kicker">Pendaftaran Berhasil</p>
        <h3 id="successTitle">Aplikasi Anda Telah Diterima</h3>
      </div>
      <div className="success-body">
        <p className="success-id">ID: {data.id}</p>
        <p>Terima kasih telah mendaftar Nusantara Future Leaders 2026. Berkas Anda sudah masuk ke sistem dan akan ditinjau panitia setelah email diverifikasi.</p>
        <ol className="success-steps">
          <li>
            {data.emailSent ? (
              <>
                <strong>Buka email {data.email}</strong> dan tekan tombol <em>Verifikasi Email</em> dalam 48 jam. Cek folder spam bila belum terlihat.
              </>
            ) : (
              <>
                <strong>Email verifikasi belum berhasil dikirim otomatis.</strong> Pendaftaran Anda tetap tersimpan; panitia akan mengirim ulang, atau minta kirim ulang melalui halaman verifikasi.
              </>
            )}
          </li>
          <li>
            <strong>Simpan ID pendaftaran</strong> ini untuk menanyakan status kepada panitia.
          </li>
          {data.whatsappGroupUrl && (
            <li>
              <strong>Gabung grup WhatsApp resmi</strong> untuk menerima pengumuman:{' '}
              <a href={data.whatsappGroupUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--forest)', fontWeight: 800 }}>
                buka grup ↗
              </a>
            </li>
          )}
        </ol>
        <button className="button button-forest" type="button" onClick={() => ref.current?.close()}>
          Tutup
        </button>
      </div>
    </dialog>
  );
}
