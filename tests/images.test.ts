import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import imageLoader from '@/lib/image-loader';
import manifest from '@/lib/image-manifest.json';
import { gallery } from '@/content/site';

const root = path.resolve(__dirname, '..');
const entries = manifest as Record<string, { name: string; width: number; height: number; widths: number[] }>;

describe('gambar responsif (npm run images)', () => {
  it('setiap varian di manifest ada di public/img', () => {
    for (const [src, e] of Object.entries(entries)) {
      expect(e.widths.length, src).toBeGreaterThan(0);
      for (const w of e.widths) expect(existsSync(path.join(root, 'public/img', `${e.name}-${w}.webp`)), `${src} @${w}`).toBe(true);
    }
  });

  it('semua gambar sumber di assets/images terdaftar (jalankan `npm run images` bila gagal)', () => {
    const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
    const base = path.join(root, 'assets/images');
    for (const file of walk(base)) expect(entries[`/${path.relative(base, file).split(path.sep).join('/')}`], file).toBeDefined();
  });

  it('foto galeri dan logo terdaftar', () => {
    for (const p of gallery) expect(entries[p.src], p.src).toBeDefined();
    expect(entries['/header-logos.png']).toBeDefined();
    expect(entries['/logo-nfl.png']).toBeDefined();
  });

  it('pemuat memilih varian terkecil yang masih ≥ lebar diminta, atau yang terbesar', () => {
    expect(imageLoader({ src: '/gambar-1.jpeg', width: 100 })).toBe('/img/gambar-1-320.webp');
    expect(imageLoader({ src: '/gambar-1.jpeg', width: 640 })).toBe('/img/gambar-1-640.webp');
    expect(imageLoader({ src: '/gambar-1.jpeg', width: 641 })).toBe('/img/gambar-1-960.webp');
    expect(imageLoader({ src: '/gambar-1.jpeg', width: 3840 })).toBe('/img/gambar-1-1920.webp');
    expect(imageLoader({ src: '/hero/tile-1.jpg', width: 300 })).toBe('/img/hero-tile-1-320.webp');
  });

  it('gambar yang belum terdaftar disajikan apa adanya', () => {
    expect(imageLoader({ src: '/belum-ada.jpeg', width: 640 })).toBe('/belum-ada.jpeg');
  });
});
