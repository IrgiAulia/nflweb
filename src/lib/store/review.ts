import { randomInt } from 'node:crypto';
import { regionOf } from '@/lib/regions';
import { computeTotal, type NewRegistration, type Registration, type ReviewPatch } from '@/lib/registration/types';
import type { Reviewer } from '@/lib/store/types';

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** ID pendaftaran mudah dibaca: NFL26-7K3QPD */
export function newRegistrationId(): string {
  let s = '';
  for (let i = 0; i < 6; i++) s += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return `NFL26-${s}`;
}

export function blankRegistration(id: string, input: NewRegistration, now = new Date()): Registration {
  const { essay, ...rest } = input;
  void essay;
  const iso = now.toISOString();
  return {
    ...rest,
    id,
    createdAt: iso,
    region: regionOf(input.province),
    folderUrl: '',
    essayUrl: '',
    cvUrl: '',
    twibbonUrl: '',
    emailVerified: false,
    verifiedAt: '',
    emailStatus: '',
    scoreEssay: null,
    scoreLeadership: null,
    scoreContribution: null,
    totalScore: null,
    status: 'Menunggu Verifikasi Email',
    notes: '',
    reviewedBy: '',
    updatedAt: iso,
    decisionEmailSentAt: '',
  };
}

/** Terapkan penilaian ke data pendaftar (murni, tanpa efek samping). */
export function applyReview(reg: Registration, patch: ReviewPatch, by: Reviewer, now = new Date()): Registration {
  const next: Registration = { ...reg };
  if ('scoreEssay' in patch) next.scoreEssay = patch.scoreEssay ?? null;
  if ('scoreLeadership' in patch) next.scoreLeadership = patch.scoreLeadership ?? null;
  if ('scoreContribution' in patch) next.scoreContribution = patch.scoreContribution ?? null;
  if (patch.status) next.status = patch.status;
  if (patch.notes !== undefined) next.notes = patch.notes;
  next.totalScore = computeTotal(next.scoreEssay, next.scoreLeadership, next.scoreContribution);
  next.reviewedBy = by.name;
  // updatedAt dipakai sebagai nomor versi (optimistic concurrency): harus selalu naik, walau dua simpanan jatuh di milidetik yang sama.
  const prev = Date.parse(reg.updatedAt);
  next.updatedAt = new Date(Number.isFinite(prev) && now.getTime() <= prev ? prev + 1 : now.getTime()).toISOString();
  return next;
}

export function reviewChanged(prev: Registration, next: Registration): boolean {
  return (
    prev.scoreEssay !== next.scoreEssay ||
    prev.scoreLeadership !== next.scoreLeadership ||
    prev.scoreContribution !== next.scoreContribution ||
    prev.status !== next.status ||
    prev.notes !== next.notes
  );
}
