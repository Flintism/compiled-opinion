import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { isIndexableRoute } from '../lib/index-policy.mjs';

const root = path.resolve('out');
const base = process.env.SITE_BASE_PATH || '';
const isPublic = process.env.SITE_PUBLIC === '1';
const origin = new URL(process.env.SITE_ORIGIN || 'https://flintism.github.io').origin;
if (base && (!/^\/(?:[A-Za-z0-9._~-]+)(?:\/[A-Za-z0-9._~-]+)*$/.test(base) || base.split('/').some((part) => part === '.' || part === '..'))) {
  throw new Error('SITE_BASE_PATH must be empty or a leading-slash path without a trailing slash');
}

const errors = [];
function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    return entry.isDirectory() ? files(file) : [file];
  });
}
function targetExists(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return false; }
  const target = path.resolve(root, `.${decoded}`);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) return false;
  return existsSync(target) && (statSync(target).isFile() || existsSync(path.join(target, 'index.html')));
}

if (!existsSync(path.join(root, 'index.html'))) throw new Error('Missing out/index.html; run npm run build first');
if (!existsSync(path.join(root, '.nojekyll'))) errors.push('Missing out/.nojekyll');
const sitemapUrls = [];
const originalRoutes = new Set(JSON.parse(readFileSync('content/original/index.json', 'utf8')).map(({ u }) => u));

for (const file of files(root).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const relative = path.relative(root, file);
  const page = `${base}/${relative.replace(/index\.html$/, '')}`;
  if (relative === 'index.html' || relative.startsWith('docs/') || (relative !== '404.html' && originalRoutes.has(`/${relative}`))) {
    const robots = html.match(/<meta name="robots" content="([^"]+)"/i)?.[1] || '';
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
    if (isPublic) {
      const indexable = isIndexableRoute(page.slice(base.length));
      const hasNoindex = /\b(?:noindex|none)\b/i.test(robots);
      if (indexable === hasNoindex) errors.push(`${relative}: unexpected indexing directive for public build`);
      if (!indexable && (!/\bfollow\b/i.test(robots) || /\b(?:nofollow|none)\b/i.test(robots))) errors.push(`${relative}: excluded public page must allow following links`);
      if (canonical !== `${origin}${page}`) errors.push(`${relative}: missing or incorrect canonical`);
      if (indexable) sitemapUrls.push(`${origin}${page}`);
    } else {
      if (!/\bnoindex\b/i.test(robots)) errors.push(`${relative}: preview must be noindex`);
      if (canonical) errors.push(`${relative}: preview must not declare a canonical`);
    }
    const head = html.slice(0, html.indexOf('</head>'));
    function tagValues(attribute) {
      return Array.from(head.matchAll(new RegExp(`<meta (?:name|property)="${attribute}" content="([^"]*)"`, 'g')), (match) => match[1]);
    }
    for (const field of ['og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:image']) {
      const values = tagValues(field);
      if (values.length !== 1 || !values[0].trim()) errors.push(`${relative}: expected one nonempty ${field}`);
    }
    if (isPublic && tagValues('og:url')[0] !== canonical) errors.push(`${relative}: og:url does not match the canonical`);
    for (const field of ['og:image', 'twitter:image']) {
      try {
        const image = new URL(tagValues(field)[0]);
        const imageBase = isPublic || relative.startsWith('docs/') ? base : '/compiled-opinion';
        if (image.protocol !== 'https:' || (isPublic && image.origin !== origin) || !image.pathname.startsWith(`${imageBase}/assets/`) || !targetExists(image.pathname.slice(imageBase.length))) {
          errors.push(`${relative}: ${field} does not identify an exported image`);
        }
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
    const url = new URL(value, `https://example.invalid${page}`);
    if (base && url.pathname !== base && !url.pathname.startsWith(`${base}/`)) {
      errors.push(`${path.relative(root, file)}: URL outside base path: ${value}`);
      continue;
    }
    const local = url.pathname.slice(base.length) || '/';
    if (!targetExists(local)) errors.push(`${path.relative(root, file)}: missing ${value}`);
  }
}

try {
  const sitemap = readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const locations = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (match) => match[1]);
  if (JSON.stringify(locations.sort()) !== JSON.stringify(sitemapUrls.sort())) {
    errors.push('Sitemap URLs do not match the expected pages for this build mode');
  }
} catch (error) {
  errors.push(`sitemap: ${error.message}`);
}

try {
  const index = JSON.parse(readFileSync(path.join(root, 'search-index.json'), 'utf8'));
  const documents = Object.values(index.docs?.docs || {});
  const pages = documents.filter((doc) => doc.type === 'page');
  if (index.type !== 'advanced' || pages.length === 0) throw new Error('search index has no pages');
  for (const doc of documents) {
    // Search results are logical Next routes; the Next router adds basePath.
    if (typeof doc.url !== 'string' || !doc.url.startsWith('/') || doc.url.startsWith('//') || !targetExists(new URL(doc.url, 'https://example.invalid').pathname)) {
      errors.push(`search index: invalid or missing route ${JSON.stringify(doc.url)}`);
    }
  }
} catch (error) {
  errors.push(`search index: ${error.message}`);
}

try {
  const originalSearch = JSON.parse(readFileSync(path.join(root, 'assets/search-index.json'), 'utf8'));
  if (originalSearch.filter(({ type }) => type === 'course').length !== 185) errors.push('Original search index is missing courses');
  for (const route of originalRoutes) if (!targetExists(route)) errors.push(`Original route missing: ${route}`);
  for (const { u } of originalSearch) if (!originalRoutes.has(u)) errors.push(`Original search has an unknown route: ${u}`);
} catch (error) {
  errors.push(`original search index: ${error.message}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`${isPublic ? 'Public' : 'Preview'} export: links, search, and indexing checks passed for ${base || '/'}`);
}
