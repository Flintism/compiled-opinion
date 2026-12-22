import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../data/site.ts';
import { productName } from '../lib/affiliates.ts';
import { joinNames } from '../lib/format.ts';
import { markdownRoute, pageToMarkdown } from '../lib/markdown.mjs';
import { origin } from '../lib/origin.mjs';
import { loadPages } from './content.mjs';

// Next also exports its not-found route as folders; /404.html is the one Cloudflare serves.
for (const dir of ['out/404', 'out/_not-found']) rmSync(dir, { recursive: true, force: true });

const pages = loadPages();
const indexable = pages.filter(({ fm }) => !fm.noindex);
const noindex = pages.filter(({ fm }) => fm.noindex);

// A .md copy of every indexable page, built from the finished HTML. Search engines should index the page, not the copy.
const headers = [
  '/_next/static/*', '  Cache-Control: public, max-age=31536000, immutable',
  // HSTS leaves out includeSubDomains: that would bind every subdomain of the zone, which the owner has not decided.
  // No page is meant to be framed, so the CTAs can't be overlaid by another site (clickjacking).
  '/*', '  Referrer-Policy: strict-origin-when-cross-origin', '  X-Content-Type-Options: nosniff', '  Strict-Transport-Security: max-age=31536000',
  '  X-Frame-Options: DENY', "  Content-Security-Policy: frame-ancestors 'none'", '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  // Next's RSC payloads (index.txt, __next.*.txt) are not pages; llms.txt and robots.txt are, so they drop the header again.
  '/*.txt', '  X-Robots-Tag: noindex', '/llms.txt', '  ! X-Robots-Tag', '/robots.txt', '  ! X-Robots-Tag',
];
for (const { route, fm } of indexable) {
  const html = readFileSync(path.join('out', route === '/' ? '' : route, 'index.html'), 'utf8');
  writeFileSync(path.join('out', markdownRoute(route)), pageToMarkdown(html, `${origin}${route}`, fm.products?.length && joinNames(fm.products.map((p) => productName[p]))));
  headers.push(markdownRoute(route), `  Link: <${origin}${route}>; rel="canonical"`);
}
for (const { route } of noindex) headers.push(route, '  X-Robots-Tag: noindex');
writeFileSync('out/_headers', `${headers.join('\n')}\n`);

// llms.txt: grouped by hub; the home page leads, then each hub's family, then the rest of the site.
const group = ({ slug, fm }) => (slug === '' || slug === 'guides' ? '' : fm.hub ?? (site.hubs.includes(slug) ? slug : 'about'));
const label = (slug) => { const fm = pages.find((p) => p.slug === slug)?.fm; return fm?.short ?? fm?.title ?? slug; };
const sections = [['', 'Start here'], ...site.hubs.map((slug) => [slug, label(slug)]), ['about', 'About this site']];
const lists = sections.map(([key, name]) => {
  const members = indexable.filter((page) => group(page) === key);
  members.sort((a, b) => (a.slug === key ? -1 : b.slug === key ? 1 : 0));
  return members.length && `## ${name}\n\n${members.map(({ route, fm }) => `- [${fm.title}](${origin}${markdownRoute(route)}): ${fm.description}`).join('\n')}`;
}).filter(Boolean);
const home = pages.find(({ slug }) => slug === '');
const intro = readFileSync('content/llms-intro.md', 'utf8').trim();
writeFileSync('out/llms.txt', `# ${site.name}\n\n> ${home.fm.description}\n\nBase URL: ${origin}/\n\n${intro}\n\n${lists.join('\n\n')}\n\n## Data\n\n- [Coddy facts (JSON)](${origin}/coddy-facts.json): the dated facts table from /coddy-facts/, with sources\n`);
writeFileSync('out/robots.txt', `User-agent: *\nAllow: /\nDisallow: /go/\n\nSitemap: ${origin}/sitemap.xml\n`);
