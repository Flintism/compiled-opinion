import { readFileSync } from 'node:fs';
import { source } from './source.ts';
import { origin } from './origin.mjs';
import type { PageFrontmatter } from './schema.ts';

export type Page = ReturnType<typeof source.getPages>[number];

export const slugOf = (page: Page) => page.slugs.join('/');
export const urlOf = (slug: string) => `${origin}/${slug ? `${slug}/` : ''}`;
export const allPages = () => source.getPages();
export const frontmatter = (page: Page) => page.data as unknown as PageFrontmatter;

/** Reading time from the MDX source, at 200 words a minute. */
export function readMinutes(page: Page) {
  const body = readFileSync(`content/pages/${page.path}`, 'utf8').replace(/^---[\s\S]*?\n---/, '').replace(/<[^>]+>|[#*`|\\{}]/g, ' ');
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}
