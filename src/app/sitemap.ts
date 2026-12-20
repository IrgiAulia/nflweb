import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/client/config';
import { galleryPath } from '@/content/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/nfl-2026/`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/aktivitas/`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}${galleryPath}/`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/aktivitas/gugus/`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${SITE_URL}/aktivitas/panitia/`, changeFrequency: 'weekly', priority: 0.7 },
  ];
}
