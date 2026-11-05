import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  return [
    { url: `${base}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/nfl-2026`, changeFrequency: 'weekly', priority: 0.9 },
  ];
}
