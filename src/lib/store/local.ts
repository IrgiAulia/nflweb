import 'server-only';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { extensionFor, type FileKind } from '@/lib/registration/files';
import { ConflictError, DuplicateEmailError, type NewRegistration, type Registration, type ReviewPatch, type UploadedFile } from '@/lib/registration/types';
import { applyReview, blankRegistration, newRegistrationId } from '@/lib/store/review';
import type { FileStream, RegistrationStore, Reviewer } from '@/lib/store/types';

interface Db {
  registrations: Registration[];
  essays: Record<string, string>;
  files: Record<string, Partial<Record<FileKind, { name: string; mime: string; path: string }>>>;
}

/** Penyimpanan berkas JSON untuk pengembangan lokal. Satu antrean tulis menjaga konsistensi dalam satu proses. */
export class LocalStore implements RegistrationStore {
  private dir: string;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(dir = process.env.LOCAL_DATA_DIR || path.join(process.cwd(), '.data')) {
    this.dir = dir;
  }

  private get dbPath() {
    return path.join(this.dir, 'registrations.json');
  }

  private async read(): Promise<Db> {
    try {
      return JSON.parse(await readFile(this.dbPath, 'utf8')) as Db;
    } catch {
      return { registrations: [], essays: {}, files: {} };
    }
  }

  private async write(db: Db) {
    await mkdir(this.dir, { recursive: true });
    const tmp = `${this.dbPath}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(db, null, 2));
    await rename(tmp, this.dbPath);
  }

  /** Jalankan mutasi secara berurutan. */
  private mutate<T>(fn: (db: Db) => Promise<T> | T): Promise<T> {
    const run = this.queue.then(async () => {
      const db = await this.read();
      const result = await fn(db);
      await this.write(db);
      return result;
    });
    this.queue = run.catch(() => undefined);
    return run;
  }

  async create(input: NewRegistration, files: UploadedFile[]): Promise<Registration> {
    return this.mutate(async (db) => {
      const email = input.email.toLowerCase();
      if (db.registrations.some((r) => r.email === email)) throw new DuplicateEmailError();
      const id = newRegistrationId();
      const reg = blankRegistration(id, { ...input, email });
      db.essays[id] = input.essay;
      db.files[id] = {};
      for (const f of files) {
        const folder = path.join(this.dir, 'files', id);
        await mkdir(folder, { recursive: true });
        const filePath = path.join(folder, `${f.kind}.${extensionFor(f.mime)}`);
        await writeFile(filePath, f.bytes);
        db.files[id][f.kind] = { name: f.name, mime: f.mime, path: filePath };
      }
      reg.folderUrl = `local://${id}`;
      reg.essayUrl = `local://${id}/essay`;
      reg.cvUrl = files.some((f) => f.kind === 'cv') ? `local://${id}/cv` : '';
      reg.twibbonUrl = files.some((f) => f.kind === 'twibbon') ? `local://${id}/twibbon` : '';
      db.registrations.push(reg);
      return reg;
    });
  }

  async findByEmail(email: string) {
    return (await this.read()).registrations.find((r) => r.email === email.toLowerCase()) ?? null;
  }

  async get(id: string) {
    return (await this.read()).registrations.find((r) => r.id === id) ?? null;
  }

  async list() {
    return (await this.read()).registrations.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async review(id: string, patch: ReviewPatch, by: Reviewer, expectedUpdatedAt?: string) {
    return this.mutate((db) => {
      const idx = db.registrations.findIndex((r) => r.id === id);
      if (idx < 0) throw new Error('Pendaftar tidak ditemukan');
      const current = db.registrations[idx];
      if (expectedUpdatedAt && current.updatedAt !== expectedUpdatedAt) throw new ConflictError(current);
      const next = applyReview(current, patch, by);
      db.registrations[idx] = next;
      return next;
    });
  }

  async markVerified(id: string) {
    return this.mutate((db) => {
      const idx = db.registrations.findIndex((r) => r.id === id);
      if (idx < 0) return null;
      const current = db.registrations[idx];
      if (current.emailVerified) return { registration: current, alreadyVerified: true };
      const now = new Date().toISOString();
      const next: Registration = {
        ...current,
        emailVerified: true,
        verifiedAt: now,
        status: current.status === 'Menunggu Verifikasi Email' ? 'Menunggu Review' : current.status,
        updatedAt: now,
      };
      db.registrations[idx] = next;
      return { registration: next, alreadyVerified: false };
    });
  }

  async setEmailStatus(id: string, status: string) {
    await this.mutate((db) => {
      const r = db.registrations.find((x) => x.id === id);
      if (r) r.emailStatus = status;
    });
  }

  async markDecisionEmailSent(id: string) {
    await this.mutate((db) => {
      const r = db.registrations.find((x) => x.id === id);
      if (r) r.decisionEmailSentAt = new Date().toISOString();
    });
  }

  async getEssay(id: string) {
    return (await this.read()).essays[id] ?? '';
  }

  async openFile(id: string, kind: FileKind): Promise<FileStream | null> {
    const meta = (await this.read()).files[id]?.[kind];
    if (!meta) return null;
    const info = await stat(meta.path).catch(() => null);
    if (!info) return null;
    return { body: Readable.toWeb(createReadStream(meta.path)) as ReadableStream<Uint8Array>, mime: meta.mime, filename: meta.name, size: info.size };
  }
}
