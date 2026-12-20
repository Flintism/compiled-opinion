import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { originalLastModified, originalSource } from '@/lib/original-site';
import { isIndexableRoute } from '@/lib/index-policy.mjs';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return originalSource.getPages()
    .map(({ url }) => url)
    .filter(isIndexableRoute)
    .map((route) => ({ url: siteUrl(route), lastModified: originalLastModified(route) }));
}
