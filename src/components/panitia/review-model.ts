import type { FileKind } from '@/lib/registration/files';
import type { Registration, SelectionStatus } from '@/lib/registration/types';

/** Bagian penilaian yang bisa diubah panitia (sama dengan ReviewPatch di API). */
export interface Draft {
  scoreEssay: number | null;
  scoreLeadership: number | null;
  scoreContribution: number | null;
  status: SelectionStatus;
  notes: string;
}

export const toDraft = (r: Registration): Draft => ({
  scoreEssay: r.scoreEssay,
  scoreLeadership: r.scoreLeadership,
  scoreContribution: r.scoreContribution,
  status: r.status,
  notes: r.notes,
});

export const sameDraft = (a: Draft, b: Draft) =>
  a.scoreEssay === b.scoreEssay && a.scoreLeadership === b.scoreLeadership && a.scoreContribution === b.scoreContribution && a.status === b.status && a.notes === b.notes;

export const statusClass = (s: string) => 's-' + s.toLowerCase().replace(/\s+/g, '-');

const parse = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};
export const fmtFull = (iso: string) => parse(iso)?.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) ?? iso;

export const isHttp = (u: string) => u.startsWith('http');

/** Label tab berkas (dipendekkan agar tab muat). */
export const FILE_TAB_LABEL: Record<FileKind, string> = {
  essay: 'Motivation letter',
  innovation: 'Esai inovasi',
  cv: 'CV',
  twibbon: 'Twibbon',
  payment: 'Bukti bayar',
};

/** Judul penuh berkas (judul iframe/gambar dan nama berkas cadangan). */
export const FILE_TITLE: Record<FileKind, string> = {
  essay: 'Motivation letter',
  innovation: 'Esai inovasi',
  cv: 'CV',
  twibbon: 'Bukti twibbon',
  payment: 'Bukti pembayaran',
};

export const fileUrlOf = (r: Registration, kind: FileKind) =>
  ({ essay: r.essayUrl, innovation: r.innovationUrl, cv: r.cvUrl, twibbon: r.twibbonUrl, payment: r.paymentUrl })[kind];

/** ID pendaftar yang sah (selaras dengan pembuatan ID di Apps Script). */
export const REGISTRATION_ID = /^NFL26-[A-Z2-9]{6}$/;
