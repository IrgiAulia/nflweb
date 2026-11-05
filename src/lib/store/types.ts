import type { FileKind } from '@/lib/registration/files';
import type { NewRegistration, Registration, ReviewPatch, UploadedFile } from '@/lib/registration/types';

export interface FileStream {
  body: ReadableStream<Uint8Array>;
  mime: string;
  filename: string;
  size?: number;
}

export interface Reviewer {
  name: string;
  email: string;
}

/**
 * Kontrak penyimpanan pendaftaran. Dua implementasi:
 * - `local`  : berkas JSON di folder `.data` (pengembangan, CI, demo tanpa kredensial)
 * - `google` : Google Sheets (sumber kebenaran) + Docs + Drive, dengan Apps Script untuk berkas & email
 */
export interface RegistrationStore {
  create(input: NewRegistration, files: UploadedFile[]): Promise<Registration>;
  findByEmail(email: string): Promise<Registration | null>;
  get(id: string): Promise<Registration | null>;
  list(): Promise<Registration[]>;
  /** Simpan penilaian. Melempar ConflictError bila `expectedUpdatedAt` tidak cocok dengan data terbaru. */
  review(id: string, patch: ReviewPatch, by: Reviewer, expectedUpdatedAt?: string): Promise<Registration>;
  markVerified(id: string): Promise<{ registration: Registration; alreadyVerified: boolean } | null>;
  setEmailStatus(id: string, status: string): Promise<void>;
  markDecisionEmailSent(id: string): Promise<void>;
  getEssay(id: string): Promise<string>;
  openFile(id: string, kind: FileKind): Promise<FileStream | null>;
}
