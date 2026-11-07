import manifest from './image-manifest.json';

type Entry = { name: string; width: number; height: number; widths: number[] };
const entries = manifest as Record<string, Entry>;

/**
 * Pemuat gambar untuk situs statis (tanpa server optimasi gambar). Varian WebP berbagai lebar dibuat saat
 * pengembangan oleh `npm run images` (scripts/optimize-images.mjs) dan disimpan di public/img/.
 * Untuk lebar yang diminta, dipilih varian terkecil yang masih ≥ lebar itu (atau yang terbesar bila tak ada).
 * Gambar yang belum terdaftar di manifest disajikan apa adanya.
 */
export default function imageLoader({ src, width }: { src: string; width: number }): string {
  const entry = entries[src];
  if (!entry) return src;
  const w = entry.widths.find((v) => v >= width) ?? entry.widths[entry.widths.length - 1];
  return `/img/${entry.name}-${w}.webp`;
}
