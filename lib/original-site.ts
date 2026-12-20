import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loader } from 'fumadocs-core/source';
import { fileUrl, siteUrl } from '@/lib/site';
import { markdownRoute } from '@/lib/markdown.mjs';
import { renderOriginal } from '@/lib/render-original.mjs';
import { isIndexableRoute } from '@/lib/index-policy.mjs';
import { buildRecords } from '@/lib/search-index.mjs';
import index from '@/content/original/index.json';

const directory = path.join(process.cwd(), 'content/original');
const entries = index.map((entry) => {
  if (entry.u !== '/' && !/^\/(?:[\w-]+\/)?[\w-]+\.html$/.test(entry.u)) {
    throw new Error(`Invalid original route: ${entry.u}`);
  }
  const slug = entry.u === '/' ? 'index' : entry.u.slice(1, -5);
  return { type: 'page' as const, path: `${slug}.md`, data: { ...entry, title: entry.t, description: entry.d } };
});

export const originalSource = loader({
  baseUrl: '/',
  source: { files: entries },
  url: (slugs) => slugs.length ? `/${slugs.join('/')}.html` : '/',
});

const routes = new Set(originalSource.getPages().map(({ url }) => url));
if (routes.size !== index.length) throw new Error('Original Fumadocs registry is incomplete');

const read = (route: string) => readFileSync(path.join(directory, route === '/' ? 'index.html' : route.slice(1)), 'utf8');

export function originalSearch() {
  return buildRecords(directory);
}

/** The page's own visible "Last updated" date, if it has one. */
export function originalLastModified(route: string): string | undefined {
  return read(route).match(/updated:?\s*<time datetime="(\d{4}-\d\d-\d\d)"/i)?.[1];
}

export function originalDocument(route: string): Response {
  if (!routes.has(route)) return new Response('Not found', { status: 404 });
  const html = renderOriginal(read(route), {
    canonical: siteUrl(route),
    indexable: isIndexableRoute(route),
    ref: process.env.CODDY_AFFILIATE_REF?.trim(),
    markdown: fileUrl(markdownRoute(route)),
    llms: fileUrl('/llms.txt'),
  });
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
