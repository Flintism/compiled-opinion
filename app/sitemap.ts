import type { MetadataRoute } from 'next';
import { allPages, frontmatter, slugOf, urlOf } from '@/lib/pages';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return allPages().filter((page) => !frontmatter(page).noindex)
    .map((page) => ({ url: urlOf(slugOf(page)), lastModified: frontmatter(page).dateModified }));
}
