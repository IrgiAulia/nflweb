import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { COLUMNS, HEADERS, LAST_COL, colLetter, fromRow, toRow } from '@/lib/google/columns';
import { STATUSES } from '@/lib/registration/types';
import { blankRegistration } from '@/lib/store/review';

const code = readFileSync(path.resolve(__dirname, '../apps-script/Code.gs'), 'utf8');

describe('kontrak kolom Sheet ↔ Apps Script', () => {
  it('daftar kolom Code.gs identik dengan src/lib/google/columns.ts (urutan, key, header)', () => {
    const block = code.slice(code.indexOf('var COLUMNS = ['), code.indexOf('];', code.indexOf('var COLUMNS = [')));
    const pairs = [...block.matchAll(/\['(\w+)',\s*'([^']+)'\]/g)].map((m) => [m[1], m[2]]);
    expect(pairs).toEqual(COLUMNS.map((c) => [c.key, c.header]));
  });
  it('daftar status Code.gs identik dengan STATUSES', () => {
    const m = code.match(/var STATUSES = \[([^\]]+)\]/)!;
    const list = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
    expect(list).toEqual([...STATUSES]);
  });
});

describe('baris Sheet', () => {
  it('huruf kolom', () => {
    expect(colLetter(0)).toBe('A');
    expect(colLetter(25)).toBe('Z');
    expect(colLetter(26)).toBe('AA');
    expect(LAST_COL).toBe(colLetter(COLUMNS.length - 1));
    expect(HEADERS).toHaveLength(COLUMNS.length);
  });
  it('toRow → fromRow mempertahankan data (round-trip)', () => {
    const r = {
      ...blankRegistration('NFL26-AAAAAA', { fullName: 'Budi', email: 'B@x.id', whatsapp: '62812', instagram: '@b', schoolName: 'S', city: 'C', province: 'Bali', grade: 'X', orgName: 'O', orgPosition: 'Ketua', orgTerm: '25/26', essay: '' } as never),
      emailVerified: true,
      scoreEssay: 4,
      scoreLeadership: 5,
      scoreContribution: null,
      totalScore: 9,
      status: 'Sedang Direview' as const,
    };
    const row = toRow(r);
    expect(row).toHaveLength(COLUMNS.length);
    const back = fromRow(row)!;
    expect(back).toMatchObject({ id: r.id, email: 'b@x.id', emailVerified: true, scoreEssay: 4, scoreContribution: null, totalScore: 9, status: 'Sedang Direview', region: 'Nusa Tenggara, Bali, dan Maluku' });
  });
  it('baris tanpa ID diabaikan; status tak dikenal jatuh ke "Menunggu Review"', () => {
    expect(fromRow([])).toBeNull();
    const row = toRow(blankRegistration('NFL26-AAAAAA', { fullName: 'x', email: 'x@x.id', province: 'Bali' } as never));
    row[COLUMNS.findIndex((c) => c.key === 'status')] = 'Status Ngawur';
    expect(fromRow(row)!.status).toBe('Menunggu Review');
  });
});
