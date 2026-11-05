export const STATUSES = ['Menunggu Verifikasi Email', 'Menunggu Review', 'Sedang Direview', 'Lolos', 'Cadangan', 'Tidak Lolos'] as const;
export type SelectionStatus = (typeof STATUSES)[number];
export const FINAL_STATUSES: SelectionStatus[] = ['Lolos', 'Cadangan', 'Tidak Lolos'];
/** Status yang boleh dipilih reviewer biasa (keputusan akhir hanya admin). */
export const REVIEWER_STATUSES: SelectionStatus[] = ['Menunggu Review', 'Sedang Direview'];

export type Role = 'admin' | 'reviewer';

export interface Registration {
  id: string;
  createdAt: string;
  fullName: string;
  email: string;
  whatsapp: string;
  instagram: string;
  schoolName: string;
  city: string;
  province: string;
  region: string;
  grade: string;
  orgName: string;
  orgPosition: string;
  orgTerm: string;
  folderUrl: string;
  essayUrl: string;
  cvUrl: string;
  twibbonUrl: string;
  emailVerified: boolean;
  verifiedAt: string;
  emailStatus: string;
  scoreEssay: number | null;
  scoreLeadership: number | null;
  scoreContribution: number | null;
  totalScore: number | null;
  status: SelectionStatus;
  notes: string;
  reviewedBy: string;
  updatedAt: string;
  decisionEmailSentAt: string;
}

export type NewRegistration = Omit<
  Registration,
  | 'id' | 'createdAt' | 'region' | 'folderUrl' | 'essayUrl' | 'cvUrl' | 'twibbonUrl' | 'emailVerified' | 'verifiedAt' | 'emailStatus'
  | 'scoreEssay' | 'scoreLeadership' | 'scoreContribution' | 'totalScore' | 'status' | 'notes' | 'reviewedBy' | 'updatedAt' | 'decisionEmailSentAt'
> & { essay: string };

export interface UploadedFile {
  kind: 'cv' | 'twibbon';
  name: string;
  mime: string;
  bytes: Uint8Array;
}

export interface ReviewPatch {
  scoreEssay?: number | null;
  scoreLeadership?: number | null;
  scoreContribution?: number | null;
  status?: SelectionStatus;
  notes?: string;
}

export class ConflictError extends Error {
  constructor(public latest: Registration) {
    super('Data telah diubah oleh pengguna lain');
    this.name = 'ConflictError';
  }
}
export class DuplicateEmailError extends Error {
  constructor() {
    super('Email sudah terdaftar');
    this.name = 'DuplicateEmailError';
  }
}

export function computeTotal(a: number | null, b: number | null, c: number | null): number | null {
  if (a == null && b == null && c == null) return null;
  return (a ?? 0) + (b ?? 0) + (c ?? 0);
}

export const SCORE_CRITERIA = [
  { key: 'scoreEssay', label: 'Esai & motivasi', hint: 'Kejelasan gagasan, kedalaman refleksi, kaidah penulisan' },
  { key: 'scoreLeadership', label: 'Rekam jejak kepemimpinan', hint: 'Peran, capaian, dan konsistensi di organisasi (CV)' },
  { key: 'scoreContribution', label: 'Rencana kontribusi', hint: 'Dampak nyata yang akan dibawa untuk daerah/sekolah' },
] as const;
export const MAX_TOTAL_SCORE = 15;
