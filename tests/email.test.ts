import { describe, expect, it } from 'vitest';
import { suggestEmail, webmailFor } from '@/lib/registration/email';

describe('suggestEmail (dugaan salah ketik domain)', () => {
  it.each([
    ['budi@gmial.com', 'budi@gmail.com'], // huruf tertukar
    ['budi@gamil.com', 'budi@gmail.com'],
    ['budi@gmai.com', 'budi@gmail.com'], // huruf hilang
    ['budi@gmail.con', 'budi@gmail.com'], // TLD salah
    ['budi@gmail.co', 'budi@gmail.com'],
    ['budi@gmail.cm', 'budi@gmail.com'],
    ['budi@hotmial.com', 'budi@hotmail.com'],
    ['budi@outlok.com', 'budi@outlook.com'],
    ['budi@yahooo.com', 'budi@yahoo.com'],
    ['budi@icloud.co', 'budi@icloud.com'],
    ['  BUDI@GMIAL.COM ', 'budi@gmail.com'], // dinormalkan; bagian lokal tidak diubah selain huruf kecil
    ['budi.santoso+nfl@gmial.com', 'budi.santoso+nfl@gmail.com'],
  ])('%s → %s', (input, expected) => {
    expect(suggestEmail(input)).toBe(expected);
  });

  it.each([
    'budi@gmail.com',
    'budi@yahoo.co.id',
    'budi@mail.com', // sah, mirip gmail.com
    'budi@ymail.com',
    'budi@gmx.com',
    'budi@student.ugm.ac.id',
    'budi@sman1makassar.sch.id',
    'budi@gmail.co.id', // terlalu jauh dari domain populer manapun
    'budi@yahoo.fr',
    'budi@example.com',
    'budi@localhost', // tanpa titik: biarkan validasi format yang menangani
    'budi@',
    '@gmail.com',
    'budi',
    '',
  ])('tidak menebak untuk %j', (input) => {
    expect(suggestEmail(input)).toBeNull();
  });
});

describe('webmailFor', () => {
  it('mengenali webmail populer tanpa membedakan huruf besar/kecil', () => {
    expect(webmailFor('budi@gmail.com')).toEqual({ name: 'Gmail', url: 'https://mail.google.com/' });
    expect(webmailFor(' Budi@GMAIL.com ')?.name).toBe('Gmail');
    expect(webmailFor('budi@yahoo.co.id')?.name).toBe('Yahoo Mail');
    expect(webmailFor('budi@hotmail.com')?.name).toBe('Outlook');
    expect(webmailFor('budi@icloud.com')?.name).toBe('iCloud Mail');
  });
  it('null untuk domain sekolah/kampus atau input tidak lengkap', () => {
    expect(webmailFor('budi@sman1.sch.id')).toBeNull();
    expect(webmailFor('budi')).toBeNull();
    expect(webmailFor('')).toBeNull();
  });
  it('semua tautan webmail memakai https', () => {
    for (const d of ['gmail.com', 'googlemail.com', 'yahoo.com', 'ymail.com', 'outlook.com', 'live.com', 'icloud.com']) {
      expect(webmailFor(`a@${d}`)!.url).toMatch(/^https:\/\//);
    }
  });
});
