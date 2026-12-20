import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { origin } from '../lib/origin.mjs';
import { isIndexableRoute } from '../lib/index-policy.mjs';
import { markdownRoute } from '../lib/markdown.mjs';

const root = path.resolve('out');
const errors = [];
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(dir, entry.name);
  return entry.isDirectory() ? files(file) : [file];
});
function targetExists(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return false; }
  const target = path.resolve(root, `.${decoded}`);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) return false;
  return existsSync(target) && (statSync(target).isFile() || existsSync(path.join(target, 'index.html')));
}
const read = (name) => { try { return readFileSync(path.join(root, name), 'utf8'); } catch { errors.push(`Missing ${name}`); return ''; } };

if (!existsSync(path.join(root, 'index.html'))) throw new Error('Missing out/index.html; run npm run build first');
const originalRoutes = new Set(JSON.parse(readFileSync('content/original/index.json', 'utf8')).map(({ u }) => u));
const indexable = [...originalRoutes].filter(isIndexableRoute);
const sitemapUrls = [];
const lastUpdated = new Map();

for (const file of files(root).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const relative = path.relative(root, file);
  const page = `/${relative.replace(/index\.html$/, '')}`;
  if (relative === 'index.html' || relative.startsWith('docs/') || (relative !== '404.html' && originalRoutes.has(`/${relative}`))) {
    const robots = html.match(/<meta name="robots" content="([^"]+)"/i)?.[1] || '';
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    const isIndexable = isIndexableRoute(page);
    if (isIndexable === /\b(?:noindex|none)\b/i.test(robots)) errors.push(`${relative}: unexpected indexing directive`);
    if (!isIndexable && (!/\bfollow\b/i.test(robots) || /\b(?:nofollow|none)\b/i.test(robots))) errors.push(`${relative}: excluded page must allow following links`);
    if (canonical !== `${origin}${page}`) errors.push(`${relative}: missing or incorrect canonical`);
    if (isIndexable) {
      sitemapUrls.push(`${origin}${page}`);
      lastUpdated.set(`${origin}${page}`, html.match(/updated:?\s*<time datetime="(\d{4}-\d\d-\d\d)"/i)?.[1]);
    }
    const head = html.slice(0, html.indexOf('</head>'));
    const tagValues = (attribute) => Array.from(head.matchAll(new RegExp(`<meta (?:name|property)="${attribute}" content="([^"]*)"`, 'g')), (match) => match[1]);
    for (const field of ['og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:image']) {
      const values = tagValues(field);
      if (values.length !== 1 || !values[0].trim()) errors.push(`${relative}: expected one nonempty ${field}`);
    }
    if (tagValues('og:url')[0] !== canonical) errors.push(`${relative}: og:url does not match the canonical`);
    for (const field of ['og:image', 'twitter:image']) {
      try {
        const image = new URL(tagValues(field)[0]);
        if (image.origin !== origin || !image.pathname.startsWith('/assets/') || !targetExists(image.pathname)) errors.push(`${relative}: ${field} does not identify an exported image`);
      } catch {
        errors.push(`${relative}: invalid ${field} URL`);
      }
    }
  }
  for (const [, source] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(source);
      if (!data['@context'] || !data['@type'] || data['@type'] === 'FAQPage') errors.push(`${relative}: unexpected JSON-LD context or type`);
    } catch {
      errors.push(`${relative}: JSON-LD does not parse`);
    }
  }
  for (const match of html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)) {
    const value = match[1].replaceAll('&amp;', '&');
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)) continue;
    if (!targetExists(new URL(value, `https://example.invalid${page}`).pathname)) errors.push(`${relative}: missing ${value}`);
  }
}

try {
  const entries = Array.from(read('sitemap.xml').matchAll(/<url>([\s\S]*?)<\/url>/g), (match) => ({
    loc: match[1].match(/<loc>([^<]+)<\/loc>/)?.[1],
    lastmod: match[1].match(/<lastmod>([^<]+)<\/lastmod>/)?.[1],
  }));
  for (const { loc, lastmod } of entries) {
    if (lastmod !== lastUpdated.get(loc)) errors.push(`sitemap: ${loc} has lastmod ${lastmod}, page says ${lastUpdated.get(loc)}`);
    if (!lastmod && /\/[\w-]+\.html$/.test(loc) && !loc.includes('/courses/')) errors.push(`sitemap: article ${loc} has no lastmod`);
  }
  if (JSON.stringify(entries.map(({ loc }) => loc).sort()) !== JSON.stringify(sitemapUrls.sort())) errors.push('Sitemap URLs do not match the indexable pages');
} catch (error) {
  errors.push(`sitemap: ${error.message}`);
}

try {
  const index = JSON.parse(read('search-index.json'));
  const documents = Object.values(index.docs?.docs || {});
  if (index.type !== 'advanced' || !documents.some((doc) => doc.type === 'page')) throw new Error('search index has no pages');
  for (const { url } of documents) {
    if (typeof url !== 'string' || !url.startsWith('/') || url.startsWith('//') || !targetExists(new URL(url, 'https://example.invalid').pathname)) errors.push(`search index: invalid or missing route ${JSON.stringify(url)}`);
  }
  const originalSearch = JSON.parse(read('assets/search-index.json'));
  if (originalSearch.filter(({ type }) => type === 'course').length !== 185) errors.push('Original search index is missing courses');
  if (!read('assets/minisearch.js').includes('window.CoSearch=')) errors.push('assets/minisearch.js is missing the search code');
  for (const route of originalRoutes) if (!targetExists(route)) errors.push(`Original route missing: ${route}`);
  for (const { u } of originalSearch) if (!originalRoutes.has(u.split('#')[0])) errors.push(`Original search has an unknown route: ${u}`);
} catch (error) {
  errors.push(`search index: ${error.message}`);
}

for (const file of files(root).filter((name) => /\.(?:html|txt|md|xml|json|js|css|svg|map)$/.test(name))) {
  const text = readFileSync(file, 'utf8');
  if (text.includes('flintism.github.io')) errors.push(`${path.relative(root, file)}: mentions the old host`);
  if (text.replaceAll('github.com/Flintism/compiled-opinion/issues', '').includes('/compiled-opinion')) errors.push(`${path.relative(root, file)}: mentions the old /compiled-opinion path`);
}

if (read('robots.txt') !== `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`) errors.push('robots.txt must allow everything and name the sitemap');

const llms = read('llms.txt');
const listed = Array.from(llms.matchAll(/^- \[[^\]]+\]\(([^)]+)\)/gm), (match) => match[1]);
const expected = indexable.map((route) => `${origin}${markdownRoute(route)}`);
if (JSON.stringify([...listed].sort()) !== JSON.stringify(expected.sort())) errors.push('llms.txt must link every indexable page exactly once');
for (const url of listed) if (!url.endsWith('.md') || !targetExists(url.slice(origin.length))) errors.push(`llms.txt: link does not resolve to an exported .md: ${url}`);
const prices = read('coddy-plus-vs-pro.html');
for (const price of new Set(llms.match(/\$\d+(?:[.,]\d+)*/g))) if (!prices.includes(price)) errors.push(`llms.txt: ${price} is not on the plans page`);

const headersFile = read('_headers');
for (const route of indexable) {
  const md = markdownRoute(route);
  const markdown = read(md.slice(1));
  const canonical = `${origin}${route}`;
  if (!/^# \S/.test(markdown)) errors.push(`${route}: .md has no H1`);
  if (!markdown.includes(`\nSource: ${canonical}\n`)) errors.push(`${route}: .md does not name its canonical URL`);
  if (/<(?:div|span)\b/.test(markdown)) errors.push(`${route}: .md contains HTML`);
  if (/\]\((?!https?:\/\/|mailto:)/.test(markdown)) errors.push(`${route}: .md has a relative link`);
  if (!headersFile.includes(`\n${md}\n  Link: <${canonical}>; rel="canonical"`)) errors.push(`_headers: no canonical for ${md}`);
  const head = read(route === '/' ? 'index.html' : route.slice(1)).split('</head>')[0];
  for (const [rel, target] of [['alternate', `${origin}${md}`], ['describedby', `${origin}/llms.txt`]]) {
    if (!head.includes(`<link rel="${rel}" type="text/markdown" href="${target}">`)) errors.push(`${route}: missing ${rel} link to ${target}`);
    else if (!targetExists(target.slice(origin.length))) errors.push(`${route}: ${rel} target does not exist`);
  }
}

// Cloudflare serves folder pages only through these rules.
const rules = read('_redirects').split('\n');
const folders = ['/', ...files(path.join(root, 'docs')).filter((file) => file.endsWith('index.html')).map((file) => `/${path.relative(root, path.dirname(file))}/`)];
for (const folder of folders) if (!rules.includes(`${folder} ${folder}index.html 200`)) errors.push(`_redirects does not serve ${folder}`);
if (!readFileSync('wrangler.jsonc', 'utf8').includes('"html_handling": "none"')) errors.push('wrangler.jsonc must keep "html_handling": "none"');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Export checks passed');
}
