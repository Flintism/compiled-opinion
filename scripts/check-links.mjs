// Internal links and fragments in out/. Targets that exist only as unported legacy pages are warnings until phase 2.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { loadPages } from './content.mjs';

const errors = [];
const warnings = [];
const legacy = new Set(readdirSync('content/original').filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)));
// Legacy pages awaiting the phase 2 port, plus pages the plan renames or adds.
const pending = new Set([...legacy, 'guides', 'coddy-finish-date-calculator', 'coddy-vs-scrimba', 'coddy-facts', 'learn-web-development-free']);
const pages = loadPages();
const htmlOf = (route) => readFileSync(path.join('out', route === '/' ? '' : route, 'index.html'), 'utf8');
const ids = new Map(pages.map(({ route }) => [route, new Set([...htmlOf(route).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))]));
const inbound = new Map(pages.map(({ route }) => [route, 0]));

for (const { route } of pages) {
  const body = htmlOf(route).match(/<main[\s\S]*<\/main>/)[0];
  for (const [, href] of body.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)) {
    if (!href.startsWith('/') || href.startsWith('/go/')) continue;
    const [target, hash] = href.split('#').map((part, i) => (i ? part : part.split('?')[0]));
    const to = target || route;
    if (to !== route && inbound.has(to)) inbound.set(to, inbound.get(to) + 1);
    if (ids.has(to)) {
      // phase 3 adds a #<course> anchor per course to /coddy-courses/; until then those links only warn
      if (hash && !ids.get(to).has(hash)) (to === '/coddy-courses/' ? warnings : errors).push(`${route}: ${href} has no #${hash}`);
    } else if (!existsSync(path.join('out', to)) ) {
      const slug = to.replace(/^\/|\/$/g, '');
      (pending.has(slug) ? warnings : errors).push(`${route}: ${href} points at a page that is not ported yet`);
    }
  }
}
for (const [route, n] of inbound) if (route !== '/' && n < 2) warnings.push(`orphan warning: ${route} has ${n} contextual inbound link(s)`);
const unique = [...new Set(warnings)];
console.log(`${unique.length} warnings (not-yet-ported targets, orphans):\n${unique.join('\n')}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; } else console.log('link checks passed');
