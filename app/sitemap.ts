import type { MetadataRoute } from 'next';
import { canonicalUrl, publicBuild } from '@/lib/site';
import { source } from '@/lib/source';
import { originalSource } from '@/lib/original-site';
import { isIndexableRoute } from '@/lib/index-policy.mjs';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!publicBuild) return [];

  const routes = [...originalSource.getPages(), ...source.getPages()].map(({ url }) => url);
  return routes.filter(isIndexableRoute).map((route) => ({
    url: canonicalUrl(route)!,
  }));
}
