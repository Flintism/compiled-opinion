import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loader } from 'fumadocs-core/source';
import { canonicalUrl } from '@/lib/site';
import { renderOriginal } from '@/lib/render-original.mjs';
import { isIndexableRoute } from '@/lib/index-policy.mjs';
import index from '@/content/original/index.json';

type IndexEntry = (typeof index)[number];
const directory = path.join(process.cwd(), 'content/original');
const basePath = process.env.NEXT_PUBLIC_SITE_BASE_PATH || '';
const entries = index.map((entry) => {
  if (entry.u !== '/' && !/^\/(?:[\w-]+\/)?[\w-]+\.html$/.test(entry.u)) {
    throw new Error(`Invalid original route: ${entry.u}`);
  }
  const slug = entry.u === '/' ? 'index' : entry.u.slice(1, -5);
  return { type: 'page' as const, path: `${slug}.md`, data: { ...entry, title: entry.t, description: entry.d } };
});

// Fumadocs owns the page registry shared by the routes, sitemap, and search.
// The original HTML is a presentation template, not a second public site.
export const originalSource = loader({
  baseUrl: '/',
  source: { files: entries },
  url: (slugs) => slugs.length ? `/${slugs.join('/')}.html` : '/',
});

const ordered = new Map(index.map((entry, position) => [entry.u, position]));
const pages = new Map(originalSource.getPages().map((page) => [page.url, page]));
if (pages.size !== index.length) throw new Error('Original Fumadocs registry is incomplete');

export function originalSearch(): IndexEntry[] {
  // Keep the original search dialog and ranking; use the registry for URLs and data.
  return [...pages.values()]
    .sort((a, b) => ordered.get(a.url)! - ordered.get(b.url)!)
    .map(({ url, data }) => ({ ...index[ordered.get(url)!], u: url, t: data.title, d: data.description ?? '' }))
    .filter(({ type }) => type === 'course' || type === 'article');
}

export function originalDocument(route: string): Response {
  const page = pages.get(route);
  if (!page) return new Response('Not found', { status: 404 });

  const file = route === '/' ? 'index.html' : page.url.slice(1);
  const template = readFileSync(path.join(directory, file), 'utf8');
  const canonical = route === '/404.html' ? undefined : canonicalUrl(route);
  const html = renderOriginal(template, basePath, canonical, isIndexableRoute(route));
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
