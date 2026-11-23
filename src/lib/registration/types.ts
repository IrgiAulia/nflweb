export const STATUSES = ['Menunggu Review', 'Sedang Direview', 'Lolos', 'Cadangan', 'Tidak Lolos'] as const;
export type SelectionStatus = (typeof STATUSES)[number];
export const FINAL_STATUSES: SelectionStatus[] = ['Lolos', 'Cadangan', 'Tidak Lolos'];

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
  scoreEssay: number | null;
  scoreLeadership: number | null;
  scoreContribution: number | null;
  totalScore: number | null;
  status: SelectionStatus;
  notes: string;
  reviewedBy: string;
  updatedAt: string;
  decisionEmailSentAt: string;
  videoUrl: string;
  jacketSize: string;
  paymentUrl: string;
  innovationUrl: string;
  motivationUrl: string;
  followIgUrl: string;
  followTiktokUrl: string;
  repostUrl: string;
}

export interface ReviewPatch {
  scoreEssay?: number | null;
  scoreLeadership?: number | null;
  scoreContribution?: number | null;
  status?: SelectionStatus;
  notes?: string;
}

export function computeTotal(a: number | null, b: number | null, c: number | null): number | null {
  if (a == null && b == null && c == null) return null;
  return (a ?? 0) + (b ?? 0) + (c ?? 0);
}

export const SCORE_CRITERIA = [
  { key: 'scoreEssay', label: 'Esai & Motivation Letter', hint: 'Kejelasan gagasan, kedalaman refleksi, kualitas isi, kaidah penulisan' },
  { key: 'scoreLeadership', label: 'Rekam jejak kepemimpinan', hint: 'Peran, capaian, dan konsistensi di organisasi (CV)' },
  { key: 'scoreContribution', label: 'Rencana kontribusi', hint: 'Dampak nyata yang akan dibawa untuk daerah/sekolah' },
] as const;
/** Skor tiap kriteria 1–10 (bilangan bulat); total = jumlah tiga kriteria. */
export const MIN_SCORE = 1;
export const MAX_SCORE = 10;
export const SCORE_VALUES = Array.from({ length: MAX_SCORE - MIN_SCORE + 1 }, (_, i) => MIN_SCORE + i);
export const MAX_TOTAL_SCORE = MAX_SCORE * SCORE_CRITERIA.length;
