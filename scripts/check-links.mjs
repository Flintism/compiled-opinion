// Internal links and fragments in out/; every page but home and legal ones needs links from 2+ other pages' article text.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { loadPages } from './content.mjs';

const errors = [];
const pages = loadPages();
const htmlOf = (route) => readFileSync(path.join('out', route === '/' ? '' : route, 'index.html'), 'utf8');
const ids = new Map(pages.map(({ route }) => [route, new Set([...htmlOf(route).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
// Distinct pages that link to each page from their article body.
const inbound = new Map(pages.map(({ route }) => [route, new Set()]));
// The article without the template's link lists (breadcrumbs, contents, changelog, "Continue with"): those links are not contextual.
const articleOf = (route) => htmlOf(route).match(/<article[\s\S]*<\/article>/)[0].replace(/<nav class="crumbs"[\s\S]*?<\/nav>/, '').replace(/<(div|section|details|nav) class="(related|tocbox|changelog)[\s\S]*?<\/\1>/g, '');

for (const { route } of pages) {
  const body = htmlOf(route).match(/<main[\s\S]*<\/main>/)[0];
  const article = articleOf(route);
  for (const [, href] of body.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
    if (!href.startsWith('/') || href.startsWith('/go/')) continue;
    const [target, hash] = href.split('#').map((part, i) => (i ? part : part.split('?')[0]));
    const to = target || route;
    if (to !== route && inbound.has(to) && article.includes(`href="${href}"`)) inbound.get(to).add(route);
    if (ids.has(to)) {
      if (hash && !ids.get(to).has(hash)) errors.push(`${route}: ${href} has no #${hash}`);
    } else if (!existsSync(path.join('out', to))) errors.push(`${route}: ${href} points at no page`);
  }
}
// The same link text for the same page reads as boilerplate past three uses site-wide (breadcrumbs, cards and
// "continue with" lists excepted; an aria-label counts as the text).
const anchors = new Map();
for (const { route } of pages) {
  const article = articleOf(route);
  for (const [, attrs, href, text] of article.matchAll(/<a\b([^>]*?\shref="(\/(?!go\/)[^"#?]*)[^"]*"[^>]*)>([\s\S]*?)<\/a>/g)) {
    if (/g-title/.test(text)) continue;
    const name = (attrs.match(/aria-label="([^"]*)"/)?.[1] ?? text.replace(/<[^>]+>/g, '')).replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').trim().toLowerCase();
    const key = `${href} "${name}"`;
    anchors.set(key, (anchors.get(key) ?? 0) + 1);
  }
}
for (const [key, n] of anchors) if (n > 3) errors.push(`link text ${key} is used ${n} times site-wide (max 3)`);
// Every page of the legacy site still has a home: top-level pages a URL, course pages an anchor on /coddy-courses/.
const RENAMED = { index: '/', courses: '/coddy-courses/', 'finish-date': '/coddy-finish-date-calculator/' };
for (const line of readFileSync('research/legacy-url-inventory-2026-12-13.csv', 'utf8').trim().split('\n').slice(1)) {
  const legacy = line.split(',')[0].replace(/\.html$/, '');
  if (legacy === '404') continue;
  const [to, hash] = legacy.startsWith('courses/') ? ['/coddy-courses/', legacy.slice(8)] : [RENAMED[legacy] ?? `/${legacy}/`];
  if (!ids.has(to) || (hash && !ids.get(to).has(hash))) errors.push(`legacy ${legacy}.html has no destination (${to}${hash ? `#${hash}` : ''})`);
}
const legal = new Set(pages.filter(({ fm }) => fm.type === 'legal').map(({ route }) => route));
for (const [route, from] of inbound) if (route !== '/' && !legal.has(route) && from.size < 2) errors.push(`${route} is linked from ${from.size} page(s) in article text (${[...from].join(', ') || 'none'}); needs 2`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; } else console.log('link checks passed');
