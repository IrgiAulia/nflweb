'use client';

import { useEffect } from 'react';
import { FILE_TAB_LABEL, fileUrlOf, fmtFull, isHttp, statusClass } from '@/components/panitia/review-model';
import type { FileState } from '@/components/panitia/useFileCache';
import { FILE_KINDS, FILE_RULES, type FileKind } from '@/lib/registration/files';
import type { Registration } from '@/lib/registration/types';

interface Props {
  reg: Registration;
  tab: FileKind;
  onTab: (kind: FileKind) => void;
  getFile: (id: string, kind: FileKind) => FileState | undefined;
  loadFile: (id: string, kind: FileKind) => Promise<void>;
  /** Bukan berkas pertama/terakhir di daftar yang sedang tampil. */
  onPrev?: () => void;
  onNext?: () => void;
  onResendVerification: () => void;
  busy: boolean;
}

/** Jeda singkat sebelum mengunduh berkas, supaya menelusuri daftar dengan ↑/↓ tidak memicu satu unduhan per pendaftar. */
const LOAD_DELAY_MS = 200;

/** Panel tengah: identitas ringkas + tab berkas (motivation letter, esai inovasi, CV, twibbon, bukti bayar) yang memenuhi tinggi layar. */
export function DocumentPane({ reg, tab, onTab, getFile, loadFile, onPrev, onNext, onResendVerification, busy }: Props) {
  const url = fileUrlOf(reg, tab);
  const hasFile = isHttp(url);
  const file = getFile(reg.id, tab);

  useEffect(() => {
    if (!hasFile || file) return; // sudah dimuat/sedang dimuat; yang gagal hanya dicoba ulang lewat tombol "Coba lagi"
    const t = window.setTimeout(() => void loadFile(reg.id, tab), LOAD_DELAY_MS);
    return () => window.clearTimeout(t);
  }, [reg.id, tab, hasFile, file, loadFile]);

  const wa = `https://wa.me/${reg.whatsapp.replace(/\D/g, '')}`;
  const ig = `https://instagram.com/${reg.instagram.replace(/^@/, '')}`;
  const title = `${FILE_RULES[tab].label} ${reg.fullName}`;

  return (
    <>
      <header className="pt-doc-head">
        <div className="pt-doc-id">
          <h1>{reg.fullName}</h1>
          <p>{reg.id} · mendaftar {fmtFull(reg.createdAt)}</p>
        </div>
        <div className="pt-doc-nav">
          <span className={`pt-badge ${statusClass(reg.status)}`}>{reg.status}</span>
          <button type="button" className="pt-icon-btn" onClick={onPrev} disabled={!onPrev} aria-label="Pendaftar sebelumnya" title="Pendaftar sebelumnya">‹</button>
          <button type="button" className="pt-icon-btn" onClick={onNext} disabled={!onNext} aria-label="Pendaftar berikutnya" title="Pendaftar berikutnya">›</button>
        </div>
      </header>

      {!reg.emailVerified && (
        <p className="pt-note">
          Email belum terverifikasi
          {' '}
          <button type="button" className="pt-link" onClick={onResendVerification} disabled={busy}>Kirim ulang email verifikasi</button>
        </p>
      )}

      <details className="pt-profile">
        <summary>
          <span>Profil & kontak</span>
          <small>{reg.schoolName} · Kelas {reg.grade} · {reg.city}</small>
        </summary>
        <dl className="pt-dl">
          <div><dt>Email</dt><dd>{reg.email} <span className={`pt-dot ${reg.emailVerified ? 'ok' : 'wait'}`}>{reg.emailVerified ? 'Terverifikasi' : 'Belum terverifikasi'}</span></dd></div>
          <div><dt>WhatsApp</dt><dd><a href={wa} target="_blank" rel="noopener noreferrer">+{reg.whatsapp}</a></dd></div>
          <div><dt>Instagram</dt><dd><a href={ig} target="_blank" rel="noopener noreferrer">{reg.instagram}</a></dd></div>
          <div><dt>Sekolah</dt><dd>{reg.schoolName} · Kelas {reg.grade}</dd></div>
          <div><dt>Lokasi</dt><dd>{reg.city}, {reg.province}</dd></div>
          <div><dt>Wilayah Get To Know</dt><dd>{reg.region || '—'}</dd></div>
          <div><dt>Organisasi</dt><dd>{reg.orgName} — {reg.orgPosition} ({reg.orgTerm})</dd></div>
          <div><dt>Status email verifikasi</dt><dd>{reg.emailStatus || '—'}</dd></div>
        </dl>
      </details>

      <div className="pt-tabs" role="tablist" aria-label="Berkas pendaftar">
        {FILE_KINDS.map((kind) => (
          <button key={kind} type="button" role="tab" id={`pt-tab-${kind}`} aria-selected={tab === kind} aria-controls="pt-viewer" onClick={() => onTab(kind)} className={isHttp(fileUrlOf(reg, kind)) ? '' : 'is-missing'}>
            {FILE_TAB_LABEL[kind]}
          </button>
        ))}
      </div>

      <section className="pt-viewer-box" id="pt-viewer" role="tabpanel" aria-labelledby={`pt-tab-${tab}`}>
        <div className="pt-viewer-bar">
          <span className="pt-viewer-name">{file?.filename ?? FILE_RULES[tab].label}</span>
          <span className="pt-viewer-links">
            {isHttp(reg.videoUrl) && <a className="pt-link" href={reg.videoUrl} target="_blank" rel="noopener noreferrer">Buka video ↗</a>}
            {file?.url && <a className="pt-link" href={file.url} target="_blank" rel="noopener noreferrer" download={file.filename}>Unduh / tab baru ↗</a>}
            {isHttp(reg.folderUrl) && <a className="pt-link" href={reg.folderUrl} target="_blank" rel="noopener noreferrer">Folder Drive ↗</a>}
          </span>
        </div>
        <div className="pt-viewer-body">
          {!hasFile ? (
            <p className="pt-muted pt-viewer-msg">Berkas tidak tersedia.</p>
          ) : file?.status === 'ready' && file.url ? (
            file.mime === 'application/pdf' ? (
              <iframe className="pt-viewer" title={title} src={file.url} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="pt-image" alt={title} src={file.url} />
            )
          ) : file?.status === 'error' ? (
            <p className="pt-muted pt-viewer-msg">
              {file.error} <button className="pt-link" type="button" onClick={() => void loadFile(reg.id, tab)}>Coba lagi</button>
            </p>
          ) : (
            <p className="pt-muted pt-viewer-msg" role="status">Memuat berkas…</p>
          )}
        </div>
      </section>
    </>
  );
}
