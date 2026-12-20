import type { Metadata } from 'next';
import { PhotoGallery } from '@/components/gallery/PhotoGallery';

export const metadata: Metadata = {
  title: 'Momen NFL 2026',
  description: 'Kumpulan momen kebersamaan dan semangat peserta NFL 2026.',
  alternates: { canonical: '/galeri' },
};

export default function GalleryPage() {
  return <PhotoGallery />;
}
