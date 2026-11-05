import { computeTotal, STATUSES, type Registration, type SelectionStatus } from '@/lib/registration/types';

/**
 * Skema kolom sheet "Pendaftar". URUTAN INI ADALAH KONTRAK dengan Apps Script (apps-script/Code.gs)
 * dan dokumen panitia. Menambah kolom baru: tambahkan di AKHIR agar sheet lama tetap valid.
 */
export const COLUMNS: { key: keyof Registration; header: string }[] = [
  { key: 'id', header: 'ID' },
  { key: 'createdAt', header: 'Waktu Daftar' },
  { key: 'fullName', header: 'Nama Lengkap' },
  { key: 'email', header: 'Email' },
  { key: 'whatsapp', header: 'WhatsApp' },
  { key: 'instagram', header: 'Instagram' },
  { key: 'schoolName', header: 'Sekolah' },
  { key: 'city', header: 'Kota/Kabupaten' },
  { key: 'province', header: 'Provinsi' },
  { key: 'region', header: 'Wilayah' },
  { key: 'grade', header: 'Kelas' },
  { key: 'orgName', header: 'Organisasi' },
  { key: 'orgPosition', header: 'Jabatan' },
  { key: 'orgTerm', header: 'Masa Jabatan' },
  { key: 'folderUrl', header: 'Link Folder' },
  { key: 'essayUrl', header: 'Link Esai (Docs)' },
  { key: 'cvUrl', header: 'Link CV' },
  { key: 'twibbonUrl', header: 'Link Twibbon' },
  { key: 'emailVerified', header: 'Email Terverifikasi' },
  { key: 'verifiedAt', header: 'Waktu Verifikasi' },
  { key: 'emailStatus', header: 'Status Email Verifikasi' },
  { key: 'scoreEssay', header: 'Skor Esai' },
  { key: 'scoreLeadership', header: 'Skor Kepemimpinan' },
  { key: 'scoreContribution', header: 'Skor Kontribusi' },
  { key: 'totalScore', header: 'Total Skor' },
  { key: 'status', header: 'Status Seleksi' },
  { key: 'notes', header: 'Catatan Reviewer' },
  { key: 'reviewedBy', header: 'Direview Oleh' },
  { key: 'updatedAt', header: 'Diperbarui Pada' },
  { key: 'decisionEmailSentAt', header: 'Email Hasil Terkirim' },
];

export const col = (key: keyof Registration) => COLUMNS.findIndex((c) => c.key === key);

export function colLetter(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export const LAST_COL = colLetter(COLUMNS.length - 1);
export const HEADERS = COLUMNS.map((c) => c.header);

const YES = 'Ya';
const NO = 'Belum';

export function toRow(r: Registration): (string | number)[] {
  return COLUMNS.map(({ key }) => {
    const v = r[key];
    if (key === 'emailVerified') return v ? YES : NO;
    if (v === null || v === undefined) return '';
    return v as string | number;
  });
}

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const num = (v: unknown): number | null => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export function fromRow(row: unknown[]): Registration | null {
  const get = (key: keyof Registration) => row[col(key)];
  const id = str(get('id')).trim();
  if (!id) return null;
  const scoreEssay = num(get('scoreEssay'));
  const scoreLeadership = num(get('scoreLeadership'));
  const scoreContribution = num(get('scoreContribution'));
  const statusRaw = str(get('status')).trim();
  const status: SelectionStatus = (STATUSES as readonly string[]).includes(statusRaw) ? (statusRaw as SelectionStatus) : 'Menunggu Review';
  return {
    id,
    createdAt: str(get('createdAt')),
    fullName: str(get('fullName')),
    email: str(get('email')).toLowerCase(),
    whatsapp: str(get('whatsapp')),
    instagram: str(get('instagram')),
    schoolName: str(get('schoolName')),
    city: str(get('city')),
    province: str(get('province')),
    region: str(get('region')),
    grade: str(get('grade')),
    orgName: str(get('orgName')),
    orgPosition: str(get('orgPosition')),
    orgTerm: str(get('orgTerm')),
    folderUrl: str(get('folderUrl')),
    essayUrl: str(get('essayUrl')),
    cvUrl: str(get('cvUrl')),
    twibbonUrl: str(get('twibbonUrl')),
    emailVerified: str(get('emailVerified')).trim().toLowerCase() === 'ya',
    verifiedAt: str(get('verifiedAt')),
    emailStatus: str(get('emailStatus')),
    scoreEssay,
    scoreLeadership,
    scoreContribution,
    // Total selalu dihitung dari komponen agar tahan terhadap rumus/ketikan manual di sheet.
    totalScore: computeTotal(scoreEssay, scoreLeadership, scoreContribution),
    status,
    notes: str(get('notes')),
    reviewedBy: str(get('reviewedBy')),
    updatedAt: str(get('updatedAt')) || str(get('createdAt')),
    decisionEmailSentAt: str(get('decisionEmailSentAt')),
  };
}
