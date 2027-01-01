import type { MetadataRoute } from 'next';
import { GAME_SEO_PAGES, SITE_URL } from '@/lib/siteConfig';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticRoutes = ['', '/strategy/', '/dice/', '/about/', '/contact/', '/privacy-policy/', '/terms/'].map(
    (path) => ({
      url: `${SITE_URL}${path || '/'}`,
      lastModified: now,
      changeFrequency: (path === '' || path === '/strategy/' || path === '/dice/' ? 'weekly' : 'monthly') as
        | 'weekly'
        | 'monthly',
      priority: path === '' ? 1.0 : path === '/strategy/' || path === '/dice/' ? 0.95 : 0.7,
    }),
  );

  const gameRoutes = GAME_SEO_PAGES.map((g) => ({
    url: `${SITE_URL}/games/${g.slug}/`,
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...gameRoutes];
}
