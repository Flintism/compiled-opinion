// Source: merchant links only through components. Output: every sponsored link is a valid /go/ link.
import { existsSync, readFileSync } from 'node:fs';
import { MERCHANT_HOSTS, SPONSORED_REL, buildAffiliateUrl, isPlacement, isProduct } from '../lib/affiliates.ts';
import { loadPages } from './content.mjs';
import catalogue from '../data/coddy-courses.json' with { type: 'json' };

// Coddy answers 200 for any /landing/ slug, so a typo would never show as broken: only crawled course pages are allowed.
const crawled = new Set(catalogue.courses.map((c) => new URL(c[4]).pathname));

const errors = [];
const legal = ['about', 'disclosure', 'privacy', 'terms'];
const hostRe = MERCHANT_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|');

for (const { file, raw, fm, slug } of loadPages()) {
  const fail = (m) => errors.push(`${file}: ${m}`);
  // <Source href="..."> is the one allowed way to cite a merchant page; it rejects tracking itself.
  // A merchant URL inside an archive.org link is not a merchant link.
  const bare = raw.replace(/<Source\s+href="[^"]*"/g, '<Source');
  if (new RegExp(`(?<![/\\w.:-])https?://(?:${hostRe})`, 'i').test(bare)) fail('raw merchant URL; use <AffiliateLink>, <CtaCard> or <Source>');
  if (/[?&](?:ref|via|af_sub1|af_web_dp|subId1)=|trk\.udemy/i.test(raw)) fail('hardcoded tracking parameter');
  const used = new Set();
  for (const [, tag, attrs] of raw.matchAll(/<(AffiliateLink|CtaCard)\b([^>]*)>/g)) {
    const prop = (name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const [product, placement, href] = ['product', 'placement', 'href'].map(prop);
    if (!isProduct(product)) { fail(`<${tag}> needs a valid product, got ${product}`); continue; }
    used.add(product);
    if (!isPlacement(placement)) fail(`<${tag}> bad placement "${placement}"`);
    try { buildAffiliateUrl(product, href); } catch (e) { fail(`<${tag}> ${e.message}`); }
    if (product === 'coddy' && href?.startsWith('/landing/') && !crawled.has(href.replace(/\/$/, ''))) fail(`<${tag}> ${href} is not a course in our Coddy crawl`);
  }
  if (fm.primaryProduct) used.add(fm.primaryProduct);
  for (const p of used) if (!fm.products?.includes(p)) fail(`links to ${p} but products[] does not list it`);
  if (legal.includes(slug) && (used.size || fm.products?.length)) fail('affiliate links are not allowed on this page');

  // The built page.
  const out = `out/${slug}${slug ? '/' : ''}index.html`;
  if (!existsSync(out)) { fail(`no ${out}; run the build first`); continue; }
  const html = readFileSync(out, 'utf8');
  for (const [, attrs] of html.matchAll(/<a\b([^>]*)>/g)) {
    const get = (name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const href = get('href') ?? '';
    const go = href.match(/^\/go\/([a-z]+)\/([^/]+)\/\?u=(.+)$/);
    if (go) {
      if (!isProduct(go[1]) || !isPlacement(go[2])) fail(`bad /go/ link ${href}`);
      if (get('rel') !== SPONSORED_REL) fail(`${href} needs rel="${SPONSORED_REL}"`);
      if (get('data-product') !== go[1] || get('data-placement') !== go[2]) fail(`${href} needs matching data-product and data-placement`);
      if (legal.includes(slug)) fail('/go/ link on a legal page');
    } else if (/^https?:\/\//.test(href) && MERCHANT_HOSTS.includes(new URL(href).hostname)) {
      if (/sponsored/.test(get('rel') ?? '') || new URL(href).search) fail(`merchant link outside /go/: ${href}`);
    }
  }
}
console.log(errors.length ? errors.join('\n') : 'affiliate checks passed');
process.exitCode = errors.length ? 1 : 0;
