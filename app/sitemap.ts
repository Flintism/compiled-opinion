import type { MetadataRoute } from 'next';
import { canonicalUrl, publicBuild } from '@/lib/site';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!publicBuild) return [];

  return ['/', ...source.getPages().map((page) => page.url)].map((route) => ({
    url: canonicalUrl(route)!,
  }));
}
