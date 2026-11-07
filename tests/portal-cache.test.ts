import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Registration } from '@/lib/registration/types';

// api.ts membaca alamat server saat dimuat dan memakai `window.setTimeout` di browser.
vi.stubEnv('NEXT_PUBLIC_APPS_SCRIPT_URL', 'https://script.example/exec');
vi.stubGlobal('window', globalThis);

const { pollRegistration, pollRegistrations, getFile } = await import('@/lib/client/api');
const cache = await import('@/lib/client/portal-cache');

const reg = (id: string, name: string) => ({ id, fullName: name }) as Registration;
const A = reg('NFL26-AAAAAA', 'Ayu');
const B = reg('NFL26-BBBBBB', 'Budi');

type Call = { action: string; payload: Record<string, unknown> };
let calls: Call[] = [];
let respond: (c: Call) => unknown = () => ({});

beforeEach(() => {
  cache.clearPortalCache();
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init: { body: string }) => {
      const c = JSON.parse(init.body) as Call;
      calls.push(c);
      return { text: async () => JSON.stringify({ ok: true, data: await respond(c) }) };
    }),
  );
});

describe('daftar pendaftar', () => {
  it('halaman yang baru dibuka mengirim revisi cache; "tidak berubah" → daftar tersimpan dipakai', async () => {
    respond = () => ({ rev: 'r1', changed: true, registrations: [A, B], sheetUrl: 'https://sheet' });
    const first = await pollRegistrations('s', null);
    expect(first).toMatchObject({ changed: true, rev: 'r1' });
    expect(calls[0].payload.rev).toBeUndefined();

    respond = (c) => (c.payload.rev === 'r1' ? { rev: 'r1', changed: false } : { rev: 'r2', changed: true, registrations: [A], sheetUrl: '' });
    const second = await pollRegistrations('s', null);
    expect(calls[1].payload.rev).toBe('r1');
    expect(second).toMatchObject({ changed: true, rev: 'r1', registrations: [A, B], sheetUrl: 'https://sheet' });
  });

  it('polling berkala (rev diketahui) tetap melaporkan "tidak berubah" apa adanya', async () => {
    respond = () => ({ rev: 'r1', changed: true, registrations: [A], sheetUrl: '' });
    await pollRegistrations('s', null);
    respond = () => ({ rev: 'r1', changed: false });
    expect(await pollRegistrations('s', 'r1')).toEqual({ rev: 'r1', changed: false });
  });

  it('revisi di server berubah → data baru menggantikan cache', async () => {
    respond = () => ({ rev: 'r1', changed: true, registrations: [A], sheetUrl: '' });
    await pollRegistrations('s', null);
    respond = () => ({ rev: 'r2', changed: true, registrations: [A, B], sheetUrl: '' });
    const res = await pollRegistrations('s', null);
    expect(res).toMatchObject({ rev: 'r2', registrations: [A, B] });
    expect(cache.getList()?.rev).toBe('r2');
  });
});

describe('detail pendaftar', () => {
  it('memakai baris dari daftar bila revisi sama (tanpa membaca ulang Spreadsheet)', async () => {
    respond = () => ({ rev: 'r1', changed: true, registrations: [A, B], sheetUrl: '' });
    await pollRegistrations('s', null);
    respond = (c) => (c.payload.rev === 'r1' ? { rev: 'r1', changed: false } : { rev: 'r9', changed: true, registration: B });
    const res = await pollRegistration('s', B.id, null);
    expect(calls.at(-1)).toMatchObject({ action: 'get', payload: { id: B.id, rev: 'r1' } });
    expect(res).toMatchObject({ changed: true, registration: B });
  });

  it('tanpa cache → permintaan penuh; revisi berubah → data dari server', async () => {
    respond = () => ({ rev: 'r5', changed: true, registration: A });
    expect(await pollRegistration('s', A.id, null)).toMatchObject({ changed: true, registration: A });
    expect(calls[0].payload.rev).toBeUndefined();
    const updated = { ...A, fullName: 'Ayu Baru' } as Registration;
    respond = () => ({ rev: 'r6', changed: true, registration: updated });
    expect(await pollRegistration('s', A.id, null)).toMatchObject({ registration: updated });
  });
});

describe('berkas pendaftar', () => {
  const file = { mime: 'application/pdf', filename: 'esai.pdf', base64: 'QUJD' };

  it('diambil sekali; panggilan berikutnya dan permintaan serentak memakai hasil yang sama', async () => {
    respond = async () => {
      await new Promise((r) => setTimeout(r, 5));
      return file;
    };
    const [x, y] = await Promise.all([getFile('s', A.id, 'essay'), getFile('s', A.id, 'essay')]);
    expect(x).toEqual(file);
    expect(y).toEqual(file);
    await getFile('s', A.id, 'essay');
    expect(calls.filter((c) => c.action === 'getFile')).toHaveLength(1);
    await getFile('s', A.id, 'cv');
    expect(calls.filter((c) => c.action === 'getFile')).toHaveLength(2);
  });

  it('galat tidak disimpan (boleh dicoba lagi) dan cache dikosongkan saat keluar/masuk', async () => {
    vi.mocked(fetch).mockImplementationOnce(async () => {
      throw new TypeError('network');
    });
    await expect(getFile('s', A.id, 'essay')).rejects.toMatchObject({ code: 'network' });
    respond = () => file;
    await getFile('s', A.id, 'essay');
    await getFile('s', A.id, 'essay');
    expect(calls.filter((c) => c.action === 'getFile')).toHaveLength(1);
    cache.clearPortalCache();
    await getFile('s', A.id, 'essay');
    expect(calls.filter((c) => c.action === 'getFile')).toHaveLength(2);
  });

  it('batas memori: berkas tertua dibuang lebih dulu, yang baru dipakai dipertahankan', () => {
    const big = (n: string) => ({ mime: 'application/pdf', filename: n, base64: 'x'.repeat(18_000_000) });
    cache.setFileCached('a', big('a'));
    cache.setFileCached('b', big('b'));
    expect(cache.getFileCached('a')).not.toBeNull(); // 'a' dipakai lagi → jadi yang terbaru
    cache.setFileCached('c', big('c')); // total 54 jt > 40 jt → 'b' (tertua) dibuang
    expect(cache.getFileCached('b')).toBeNull();
    expect(cache.getFileCached('a')).not.toBeNull();
    expect(cache.getFileCached('c')).not.toBeNull();
  });
});
