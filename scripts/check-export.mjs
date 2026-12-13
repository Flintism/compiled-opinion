import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve('out');
const base = process.env.SITE_BASE_PATH || '';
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

for (const file of files(root).filter((name) => name.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const page = `${base}/${path.relative(root, file).replace(/index\.html$/, '')}`;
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

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Export links and search index verified for ${base || '/'} (${root})`);
}
