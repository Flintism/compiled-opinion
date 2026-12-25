// Metadata, JSON-LD, dates and exports of every page in out/, against its frontmatter.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { origin } from '../lib/origin.mjs';
import { productName } from '../lib/affiliates.ts';
import { joinNames } from '../lib/format.ts';
import { markdownRoute } from '../lib/markdown.mjs';
import { loadPages } from './content.mjs';

const errors = [];
const read = (name) => { try { return readFileSync(path.join('out', name), 'utf8'); } catch { errors.push(`Missing out/${name}`); return ''; } };
const pages = loadPages();
const sitemap = read('sitemap.xml');
const llms = read('llms.txt');
const seen = { title: new Map(), description: new Map() };
const articleTypes = ['guide', 'review', 'comparison', 'alternatives', 'post'];
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

for (const { fm, route, slug, file } of pages) {
  const fail = (m) => errors.push(`${file}: ${m}`);
  const html = read(path.join(slug, 'index.html'));
  const url = `${origin}${route}`;
  const head = html.slice(0, html.indexOf('</head>'));
  const tags = (attr) => [...head.matchAll(new RegExp(`<meta (?:name|property)="${attr}" content="([^"]*)"`, 'g'))].map((m) => decode(m[1]));
  const one = (attr) => { const v = tags(attr); if (v.length !== 1 || !v[0]) fail(`expected one nonempty ${attr}`); return v[0]; };

  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)];
  if (h1s.length !== 1 || decode(h1s[0][1].replace(/<[^>]+>/g, '')) !== fm.title) fail('needs exactly one H1 equal to the frontmatter title');
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (title !== fm.seoTitle || title.length > 60) fail(`title "${title}" must equal seoTitle and be at most 60 characters`);
  if (one('description') !== fm.description || fm.description.length < 120 || fm.description.length > 160) fail('description mismatch or not 120-160 characters');
  for (const [kind, value] of [['title', title], ['description', fm.description]]) {
    if (seen[kind].has(value)) fail(`${kind} duplicates ${seen[kind].get(value)}`);
    seen[kind].set(value, file);
  }
  const canonical = head.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (canonical !== url) fail(`canonical ${canonical} should be ${url}`);
  if (one('og:url') !== url) fail('og:url differs from the canonical');
  if (one('og:type') !== (articleTypes.includes(fm.type) ? 'article' : 'website')) fail(`og:type does not match type ${fm.type}`);
  if (one('og:image:alt') !== fm.title) fail('og:image:alt should be the title');
  if (one('og:image:width') !== '1200' || one('og:image:height') !== '630') fail('og image size must be 1200x630');
  one('og:site_name'); one('og:locale'); one('og:title'); one('og:description'); one('twitter:card');
  const image = new URL(one('og:image'));
  const imageFile = path.join('out', image.pathname);
  if (image.origin !== origin || !existsSync(imageFile)) fail(`og:image ${image} is not an exported file`);
  else if (readFileSync(imageFile).readUInt32BE(16) !== 1200 || readFileSync(imageFile).readUInt32BE(20) !== 630) fail('og image is not 1200x630');
  if (articleTypes.includes(fm.type) && (!tags('article:published_time').length || one('article:modified_time') !== `${fm.dateModified}T00:00:00Z`)) fail('article times missing or wrong');
  if (/\bnoindex\b/.test(tags('robots').join()) !== !!fm.noindex) fail('robots meta does not match noindex');
  if ((head.match(/<meta name="theme-color"/g) ?? []).length !== 2) fail('expected one theme-color pair');
  const icon = head.match(/<link rel="icon" href="\/([^"?]+)/)?.[1];
  if (!icon || !existsSync(path.join('out', icon))) fail('no rel="icon" link to an exported file');
  if (head.includes('type="text/markdown"') === !!fm.noindex) fail('rel="alternate" text/markdown should be on indexable pages only');

  // JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (blocks.length !== 1) { fail('expected exactly one JSON-LD block'); continue; }
  let graph;
  try { graph = JSON.parse(blocks[0][1])['@graph']; } catch (e) { fail(`JSON-LD does not parse: ${e.message}`); continue; }
  const idsInGraph = new Set(graph.map((n) => n['@id']));
  if (idsInGraph.size !== graph.length) fail('duplicate @id in the graph');
  const refs = (node) => (node && typeof node === 'object' ? Object.entries(node).flatMap(([k, v]) => k === '@id' && Object.keys(node).length === 1 ? [v] : refs(v)) : []);
  for (const ref of graph.flatMap((n) => Object.values(n).flatMap(refs))) if (!idsInGraph.has(ref) && !ref.includes('/about/#')) fail(`@id ${ref} does not resolve`);
  if (graph.filter((n) => n['@type'] === 'Organization').length !== 1) fail('expected one Organization');
  for (const a of fm.authors) if (!graph.some((n) => n['@id'] === `${origin}/about/#${a}` && n['@type'] === 'Person')) fail(`no Person node for ${a}`);
  const node = graph.find((n) => n['@id'] === `${url}#webpage`);
  if (!node) fail('no #webpage node');
  if (node?.dateModified.slice(0, 10) !== fm.dateModified || !/T.*(Z|[+-]\d\d:\d\d)$/.test(node.dateModified)) fail('JSON-LD dateModified wrong or has no timezone');

  // Dates: visible, frontmatter, changelog, sitemap
  const visible = [...html.matchAll(/Updated <time dateTime="([\d-]+)"/g)].map((m) => m[1]);
  if (visible[0] !== fm.dateModified) fail(`visible updated date ${visible[0]} != dateModified ${fm.dateModified}`);
  if (fm.changelog && fm.changelog[0].date !== fm.dateModified) fail('changelog[0] != dateModified');
  const entry = sitemap.match(new RegExp(`<loc>${url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>\\s*<lastmod>([^<]*)</lastmod>`));
  if (!fm.noindex && !entry) fail('not in the sitemap');
  if (entry && entry[1].slice(0, 10) !== fm.dateModified) fail(`sitemap lastmod ${entry[1]} != dateModified`);

  // FAQ: visible items equal the FAQPage
  const faqNode = graph.find((n) => n['@type'] === 'FAQPage');
  if (!!faqNode !== !!fm.faq) fail('FAQPage present only with frontmatter faq');
  if (fm.faq) {
    const visibleQs = [...html.matchAll(/<summary>([^<]*)<\/summary>|<h3>([^<]*)<\/h3>/g)].map((m) => decode(m[1] ?? m[2])).filter((q) => fm.faq.some((f) => f.q === q));
    if (JSON.stringify(visibleQs) !== JSON.stringify(fm.faq.map((f) => f.q))) fail('visible FAQ questions differ from frontmatter');
    if (JSON.stringify(faqNode.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])) !== JSON.stringify(fm.faq.map((f) => [f.q, plain(f.a)]))) fail('FAQPage differs from frontmatter');
  }

  // noindex pages stay out of every export; indexable ones have a .md copy
  const md = markdownRoute(route);
  if (fm.noindex) {
    if (sitemap.includes(url) || llms.includes(url) || llms.includes(md) || existsSync(path.join('out', md))) fail('noindex page appears in an export');
  } else {
    const copy = read(md.slice(1));
    if (!copy.startsWith(`# ${fm.title}\n`)) fail('.md copy should start with the title');
    if (!llms.includes(`${origin}${md}`)) fail('missing from llms.txt');
    // Pages with products state the disclosure once, as a plain line; the client-side sentence must not leak in.
    const line = fm.products?.length ? `We earn a commission if you buy through the ${joinNames(fm.products.map((p) => productName[p]))} links on this page: ${origin}/disclosure/` : '';
    if (line && !copy.includes(line)) fail('.md copy is missing its disclosure line');
    if (fm.type !== 'legal' && (copy.match(/We earn a commission if you buy/g)?.length ?? 0) !== (line ? 1 : 0)) fail('.md copy carries client-side disclosure text');
    if (/\]\([^)]*\/go\//.test(copy)) fail('.md copy still has /go/ links');
  }
}
for (const f of ['robots.txt', '_headers', 'llms.txt', '404.html']) read(f);
if (!/Disallow: \/go\//.test(read('robots.txt'))) errors.push('robots.txt must disallow /go/');
for (const h of ['Strict-Transport-Security', 'X-Frame-Options', 'X-Robots-Tag: noindex']) if (!read('_headers').includes(h)) errors.push(`_headers is missing ${h}`);
if (existsSync('out/_redirects')) errors.push('out/_redirects should not exist');
console.log(errors.length ? errors.join('\n') : `export checks passed for ${pages.length} pages`);
process.exitCode = errors.length ? 1 : 0;
