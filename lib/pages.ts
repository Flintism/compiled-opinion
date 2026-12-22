import { readFileSync } from 'node:fs';
import { source } from './source.ts';
import { origin } from './origin.mjs';
import type { PageFrontmatter } from './schema.ts';

export type Page = ReturnType<typeof source.getPages>[number];

export const slugOf = (page: Page) => page.slugs.join('/');
export const urlOf = (slug: string) => `${origin}/${slug ? `${slug}/` : ''}`;
export const allPages = () => source.getPages();

/** The one visible label of a page (nav, footer, breadcrumbs, cards). Unported slugs fall back to a readable slug; check-links flags them. */
export function labelOf(slug: string) {
  const page = source.getPage(slug ? [slug] : []);
  if (!page) return slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const fm = page.data as unknown as PageFrontmatter;
  return fm.short;
}
export const frontmatter = (page: Page) => page.data as unknown as PageFrontmatter;

/** Hub slugs above a page, outermost first: `is-coddy-free` -> ['reviews', 'coddy-review']. */
export function trailOf(hub?: string): string[] {
  const up: string[] = [];
  for (let at = hub; at && !up.includes(at); at = (source.getPage([at])?.data as unknown as PageFrontmatter | undefined)?.hub) up.unshift(at);
  return up;
}

/** Reading time from the MDX source, at 200 words a minute. */
export function readMinutes(page: Page) {
  const body = readFileSync(`content/pages/${page.path}`, 'utf8').replace(/^---[\s\S]*?\n---/, '').replace(/<[^>]+>|[#*`|\\{}]/g, ' ');
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));
}

/** The first <CtaCard> for `product` in the page's MDX: the phone bar goes where the page's own main button goes. */
export function mainCta(page: Page, product: string): { href: string; title: string } | undefined {
  const raw = readFileSync(`content/pages/${page.path}`, 'utf8');
  for (const [, attrs] of raw.matchAll(/<CtaCard\b([^>]*)>/g)) {
    const prop = (name: string) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const [p, href, title] = [prop('product'), prop('href'), prop('title')];
    if (p === product && href && title) return { href, title: title.replace(/'/g, '’') };
  }
}
