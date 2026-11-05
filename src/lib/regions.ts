/** Wilayah sesi "Get To Know" — sama dengan pembagian jadwal di halaman program. */
export const REGIONS = [
  'Sulawesi & Papua',
  'Nusa Tenggara, Bali, dan Maluku',
  'Sumatera',
  'Kalimantan',
  'Jawa',
] as const;
export type Region = (typeof REGIONS)[number];

const sumatera = ['Aceh', 'Sumatera Utara', 'Sumatera Barat', 'Riau', 'Kepulauan Riau', 'Jambi', 'Sumatera Selatan', 'Kepulauan Bangka Belitung', 'Bengkulu', 'Lampung'];
const jawa = ['DKI Jakarta', 'Banten', 'Jawa Barat', 'Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur'];
const kalimantan = ['Kalimantan Barat', 'Kalimantan Tengah', 'Kalimantan Selatan', 'Kalimantan Timur', 'Kalimantan Utara'];
const sulawesiPapua = ['Sulawesi Utara', 'Gorontalo', 'Sulawesi Tengah', 'Sulawesi Barat', 'Sulawesi Selatan', 'Sulawesi Tenggara', 'Papua', 'Papua Barat', 'Papua Barat Daya', 'Papua Selatan', 'Papua Tengah', 'Papua Pegunungan'];
const nusaMaluku = ['Bali', 'Nusa Tenggara Barat', 'Nusa Tenggara Timur', 'Maluku', 'Maluku Utara'];

const entries: [string, Region][] = [
  ...sumatera.map((p) => [p, 'Sumatera'] as [string, Region]),
  ...jawa.map((p) => [p, 'Jawa'] as [string, Region]),
  ...kalimantan.map((p) => [p, 'Kalimantan'] as [string, Region]),
  ...sulawesiPapua.map((p) => [p, 'Sulawesi & Papua'] as [string, Region]),
  ...nusaMaluku.map((p) => [p, 'Nusa Tenggara, Bali, dan Maluku'] as [string, Region]),
];

export const PROVINCE_REGION: Record<string, Region> = Object.fromEntries(entries);
export const PROVINCES = entries.map(([name]) => name).sort((a, b) => a.localeCompare(b, 'id'));

export function regionOf(province: string): Region | '' {
  return PROVINCE_REGION[province] ?? '';
}
