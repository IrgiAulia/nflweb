import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, DuplicateEmailError, type NewRegistration } from '@/lib/registration/types';
import { LocalStore } from '@/lib/store/local';

const input = (email: string): NewRegistration =>
  ({ fullName: 'Budi', email, whatsapp: '6285711112222', instagram: '@budi', schoolName: 'SMA 1', city: 'Makassar', province: 'Sulawesi Selatan', grade: 'XII', orgName: 'OSIS', orgPosition: 'Ketua', orgTerm: '2025/2026', essay: 'isi esai panjang' }) as NewRegistration;
const by = { name: 'Reviewer Satu', email: 'rev@nfl.test' };
const pdf = { kind: 'cv' as const, name: 'cv.pdf', mime: 'application/pdf', bytes: new TextEncoder().encode('%PDF-1.4 test') };

let dir = '';
let store: LocalStore;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'nfl-store-'));
  store = new LocalStore(dir);
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('LocalStore', () => {
  it('membuat pendaftar, menyimpan esai & berkas, menolak email ganda', async () => {
    const r = await store.create(input('budi@example.com'), [pdf]);
    expect(r.status).toBe('Menunggu Verifikasi Email');
    expect(await store.getEssay(r.id)).toBe('isi esai panjang');
    const f = await store.openFile(r.id, 'cv');
    expect(f?.mime).toBe('application/pdf');
    expect(await store.openFile(r.id, 'twibbon')).toBeNull();
    await expect(store.create(input('BUDI@example.com'), [])).rejects.toBeInstanceOf(DuplicateEmailError);
    expect((await store.findByEmail('Budi@Example.com'))?.id).toBe(r.id);
  });

  it('verifikasi email: mengubah status sekali, idempoten', async () => {
    const r = await store.create(input('a@example.com'), []);
    const first = await store.markVerified(r.id);
    expect(first).toMatchObject({ alreadyVerified: false });
    expect(first?.registration).toMatchObject({ emailVerified: true, status: 'Menunggu Review' });
    expect(await store.markVerified(r.id)).toMatchObject({ alreadyVerified: true });
    expect(await store.markVerified('NFL26-TIDAKADA')).toBeNull();
  });

  it('review: menyimpan skor + total, dan optimistic concurrency', async () => {
    const r = await store.create(input('b@example.com'), []);
    const saved = await store.review(r.id, { scoreEssay: 4, scoreLeadership: 5, scoreContribution: 3, status: 'Sedang Direview' }, by, r.updatedAt);
    expect(saved).toMatchObject({ totalScore: 12, status: 'Sedang Direview', reviewedBy: 'Reviewer Satu' });
    // penyunting kedua masih memegang versi lama → konflik
    await expect(store.review(r.id, { notes: 'x' }, by, r.updatedAt)).rejects.toBeInstanceOf(ConflictError);
    const ok = await store.review(r.id, { notes: 'x' }, by, saved.updatedAt);
    expect(ok.notes).toBe('x');
  });

  it('tulis paralel tidak saling menimpa', async () => {
    await Promise.all(Array.from({ length: 12 }, (_, i) => store.create(input(`p${i}@example.com`), [])));
    expect(await store.list()).toHaveLength(12);
  });
});
