import { FILE_RULES, type FileKind } from '@/lib/registration/files';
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

/** Label tab berkas. Esai/CV mengikuti label formulir pendaftaran (satu sumber); label berkas gambar dipendekkan agar tab muat. */
export const FILE_TAB_LABEL: Record<FileKind, string> = {
  essay: FILE_RULES.essay.label,
  cv: FILE_RULES.cv.label,
  motivation: 'Motivation Letter',
  twibbon: 'Twibbon',
  followIg: 'Follow IG',
  followTiktok: 'Follow TikTok',
  repost: 'Repost',
  payment: 'Bukti bayar',
};

export const fileUrlOf = (r: Registration, kind: FileKind) =>
  ({ essay: r.essayUrl, cv: r.cvUrl, motivation: r.motivationUrl, twibbon: r.twibbonUrl, followIg: r.followIgUrl, followTiktok: r.followTiktokUrl, repost: r.repostUrl, payment: r.paymentUrl })[kind];

/** ID pendaftar yang sah (selaras dengan pembuatan ID di Apps Script). */
export const REGISTRATION_ID = /^NFL26-[A-Z2-9]{6}$/;
