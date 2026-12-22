// Source: merchant links only through components. Output: every sponsored link is a valid /go/ link.
import { existsSync, readFileSync } from 'node:fs';
import { MERCHANT_HOSTS, SPONSORED_REL, buildAffiliateUrl, isPlacement, isProduct } from '../lib/affiliates.ts';
import { loadPages } from './content.mjs';
import catalogue from '../data/coddy-courses.json' with { type: 'json' };

// Coddy answers 200 for any /landing/ slug, so a typo would never show as broken: only crawled course pages are allowed.
const crawled = new Set(catalogue.courses.map((c) => new URL(c[4]).pathname));

// Button labels (specs/labels-and-titles.md, "CTA labels"). Inline text links are free prose and not checked.
const CTA_LABEL = /^(?:Start Coddy's free plan|Open .+ on Coddy|Try a free Scrimba course|See Scrimba's .+ path|See .+ on Udemy)$/;
const errors = [];
const legal = ['about', 'disclosure', 'privacy', 'terms'];
const hostRe = MERCHANT_HOSTS.map((h) => h.replace(/\./g, '\\.')).join('|');

for (const { file, raw, fm, slug } of loadPages()) {
  const fail = (m) => errors.push(`${file}: ${m}`);
  // <Source href="..."> is the one allowed way to cite a merchant page; it rejects tracking itself.
  // A merchant URL inside an archive.org link is not a merchant link.
  const bare = raw.replace(/<Source\s+href="[^"]*"/g, '<Source');
  if (new RegExp(`(?<![/\\w.:-])https?://(?:${hostRe})`, 'i').test(bare)) fail('raw merchant URL; use <AffiliateLink>, <CtaCard> or <Source>');
  if (/[?&](?:ref|via|af_sub1|af_web_dp|subId1)=|trk\.udemy\.com\//i.test(raw)) fail('hardcoded tracking parameter');
  const used = new Set();
  for (const [, tag, attrs] of raw.matchAll(/<(AffiliateLink|CtaCard|UdemyPick)\b([^>]*)>/g)) {
    const prop = (name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    if (tag === 'UdemyPick') {
      // Renders only once the course is in data/udemy-courses.json; its link is built and checked there.
      used.add('udemy');
      if (!isPlacement(prop('placement'))) fail(`<UdemyPick> bad placement "${prop('placement')}"`);
      continue;
    }
    const [product, placement, href] = ['product', 'placement', 'href'].map(prop);
    if (tag === 'CtaCard' && !CTA_LABEL.test(prop('title') ?? '')) fail(`<CtaCard> title "${prop('title')}" does not follow the CTA label patterns`);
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
  const linked = new Set();
  for (const [, attrs, text] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
    const get = (name) => attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const href = get('href') ?? '';
    const go = href.match(/^\/go\/([a-z]+)\/([^/]+)\/\?u=(.+)$/);
    if (go) {
      if (!isProduct(go[1]) || !isPlacement(go[2])) fail(`bad /go/ link ${href}`);
      if (get('rel') !== SPONSORED_REL) fail(`${href} needs rel="${SPONSORED_REL}"`);
      if (get('data-product') !== go[1] || get('data-placement') !== go[2]) fail(`${href} needs matching data-product and data-placement`);
      if (legal.includes(slug)) fail('/go/ link on a legal page');
      linked.add(go[1]);
      const label = text.replace(/<[^>]+>/g, '').replace(/&#x27;|&#39;|’/g, "'").replace(/&amp;/g, '&').trim();
      if (/\bcta\b/.test(get('class') ?? '') && !CTA_LABEL.test(label)) fail(`button "${label}" does not follow the CTA label patterns`);
    } else if (/^https?:\/\//.test(href) && MERCHANT_HOSTS.includes(new URL(href).hostname)) {
      if (/sponsored/.test(get('rel') ?? '') || new URL(href).search) fail(`merchant link outside /go/: ${href}`);
    }
  }
  // The disclosure names every product in products[], so each one needs a link on the page.
  for (const p of fm.products ?? []) if (!linked.has(p)) fail(`products[] lists ${p}, but the built page has no ${p} link (the disclosure would name it for nothing)`);
}
console.log(errors.length ? errors.join('\n') : 'affiliate checks passed');
process.exitCode = errors.length ? 1 : 0;
