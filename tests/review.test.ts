import { describe, expect, it } from 'vitest';
import { applyReview, blankRegistration, newRegistrationId } from '@/lib/store/review';
import { computeTotal, type NewRegistration } from '@/lib/registration/types';

const input: NewRegistration = {
  fullName: 'Budi',
  email: 'budi@example.com',
  whatsapp: '6285711112222',
  instagram: '@budi',
  schoolName: 'SMA 1',
  city: 'Makassar',
  province: 'Sulawesi Selatan',
  grade: 'XII',
  orgName: 'OSIS',
  orgPosition: 'Ketua',
  orgTerm: '2025/2026',
  essay: 'isi esai',
} as NewRegistration;
const by = { name: 'Reviewer Satu' };

describe('ID pendaftaran', () => {
  it('berformat NFL26-XXXXXX tanpa karakter membingungkan (0/O/1/I/L)', () => {
    for (let i = 0; i < 200; i++) expect(newRegistrationId()).toMatch(/^NFL26-[A-HJKMNP-Z2-9]{6}$/);
  });
});

describe('blankRegistration', () => {
  it('status awal menunggu verifikasi, wilayah terisi, esai tidak ikut tersimpan di baris', () => {
    const r = blankRegistration('NFL26-AAAAAA', input);
    expect(r.status).toBe('Menunggu Verifikasi Email');
    expect(r.region).toBe('Sulawesi & Papua');
    expect(r.emailVerified).toBe(false);
    expect('essay' in r).toBe(false);
  });
});

describe('penilaian', () => {
  it('total skor = jumlah; kosong semua = null', () => {
    expect(computeTotal(null, null, null)).toBeNull();
    expect(computeTotal(4, 5, 3)).toBe(12);
    expect(computeTotal(4, null, null)).toBe(4);
  });
  it('applyReview murni: tidak mengubah objek asal, mencatat reviewer & waktu', () => {
    const base = blankRegistration('NFL26-AAAAAA', input, new Date('2026-11-05T09:00:00Z'));
    const next = applyReview(base, { scoreEssay: 4, scoreLeadership: 5, scoreContribution: 3, notes: 'bagus', status: 'Sedang Direview' }, by, new Date('2026-11-05T10:00:00Z'));
    expect(base.scoreEssay).toBeNull();
    expect(next.totalScore).toBe(12);
    expect(next.status).toBe('Sedang Direview');
    expect(next.reviewedBy).toBe('Reviewer Satu');
    expect(next.updatedAt).toBe('2026-11-05T10:00:00.000Z');
  });
  it('updatedAt selalu naik meski waktu sama atau mundur (nomor versi untuk deteksi konflik)', () => {
    const t = new Date('2026-11-05T10:00:00.000Z');
    const a = applyReview(blankRegistration('NFL26-AAAAAA', input, t), { notes: 'a' }, by, t);
    expect(Date.parse(a.updatedAt)).toBeGreaterThan(t.getTime());
    const b = applyReview(a, { notes: 'b' }, by, new Date(t.getTime() - 5000));
    expect(Date.parse(b.updatedAt)).toBeGreaterThan(Date.parse(a.updatedAt));
  });
  it('patch parsial tidak menghapus skor lain; null menghapus skor', () => {
    const base = applyReview(blankRegistration('NFL26-AAAAAA', input), { scoreEssay: 4, scoreLeadership: 5 }, by);
    const a = applyReview(base, { scoreContribution: 2 }, by);
    expect([a.scoreEssay, a.scoreLeadership, a.scoreContribution, a.totalScore]).toEqual([4, 5, 2, 11]);
    const b = applyReview(a, { scoreEssay: null }, by);
    expect([b.scoreEssay, b.totalScore]).toEqual([null, 7]);
  });
});
