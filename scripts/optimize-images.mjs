#!/usr/bin/env node
/**
 * Membuat varian gambar responsif (WebP) untuk situs statis.
 *
 * Sumber (asli, resolusi tinggi) ada di `assets/images/` dan tidak ikut diterbitkan. Hasilnya:
 *   public/img/<nama>-<lebar>.webp   varian berbagai lebar (hanya yang ≤ lebar asli)
 *   src/lib/image-manifest.json      daftar varian, dibaca pemuat gambar (src/lib/image-loader.ts)
 *
 * Kode tetap merujuk gambar dengan nama aslinya, mis. `/gambar-1.jpeg`; pemuat memilih berkas WebP
 * terkecil yang masih cukup tajam untuk layar pengunjung. Jalankan ulang bila menambah/mengganti gambar:
 *
 *   npm run images
 *
 * Berkas hasil di-commit supaya build (CI) tidak membutuhkan `sharp`.
 */
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIR = path.join(root, 'assets/images');
const OUT_DIR = path.join(root, 'public/img');
const MANIFEST = path.join(root, 'src/lib/image-manifest.json');

/** Sumber tambahan di luar assets/ (tetap diterbitkan apa adanya, mis. untuk og:image). */
const EXTRA = [{ file: path.join(root, 'public/logo-nfl.png'), src: '/logo-nfl.png' }];

const WIDTHS = [320, 480, 640, 960, 1280, 1920];
/** Batas lebar per gambar bila tampilan terbesarnya jauh lebih kecil dari 1920 (hemat ruang repo). */
const MAX_WIDTH = { '/header-logos.png': 960 };
const PHOTO_QUALITY = 80;
const GRAPHIC_QUALITY = 90; // logo/teks: tepi tajam + transparansi

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (/\.(jpe?g|png)$/i.test(entry.name)) yield full;
  }
}

const sources = [];
for await (const file of walk(SOURCE_DIR)) {
  const rel = path.relative(SOURCE_DIR, file).split(path.sep).join('/');
  sources.push({ file, src: '/' + rel });
}
sources.push(...EXTRA);
sources.sort((a, b) => a.src.localeCompare(b.src));

await rm(OUT_DIR, { recursive: true, force: true });
await mkdir(OUT_DIR, { recursive: true });

const manifest = {};
let totalOut = 0;
let totalIn = 0;
for (const { file, src } of sources) {
  const meta = await sharp(file).metadata();
  const hasAlpha = Boolean(meta.hasAlpha);
  const name = src.slice(1).replace(/\.[^.]+$/, '').replace(/\//g, '-');
  const maxW = Math.min(meta.width, MAX_WIDTH[src] ?? WIDTHS.at(-1));
  // Lewati lebar yang hampir sama dengan lebar terbesar (selisih < 10%): ukurannya nyaris sama, tak ada gunanya.
  const widths = [...WIDTHS.filter((w) => w * 1.1 < maxW), maxW];
  const inBytes = (await stat(file)).size;
  totalIn += inBytes;
  const sizes = [];
  for (const w of widths) {
    const out = path.join(OUT_DIR, `${name}-${w}.webp`);
    await sharp(file)
      .rotate()
      .resize({ width: w, withoutEnlargement: true })
      .webp(hasAlpha ? { quality: GRAPHIC_QUALITY, alphaQuality: 100, effort: 6 } : { quality: PHOTO_QUALITY, effort: 6 })
      .toFile(out);
    const bytes = (await stat(out)).size;
    totalOut += bytes;
    sizes.push(`${w}px=${Math.round(bytes / 1024)}KB`);
  }
  manifest[src] = { name, width: meta.width, height: meta.height, widths };
  console.log(`${src}  (${Math.round(inBytes / 1024)}KB asli, ${meta.width}×${meta.height})  →  ${sizes.join('  ')}`);
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`\n${sources.length} gambar (${Math.round(totalIn / 1024)}KB asli) → ${path.relative(root, OUT_DIR)}/ (${Math.round(totalOut / 1024)}KB seluruh varian) dan ${path.relative(root, MANIFEST)}`);
