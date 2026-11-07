/** Pilihan isian formulir. Dipisah dari schema.ts agar formulir tidak menarik zod ke bundel awal halaman. */
export const GRADES = ['X', 'XI', 'XII'] as const;
export const POSITIONS = ['Ketua', 'Wakil Ketua', 'Pengurus Inti Lainnya'] as const;
