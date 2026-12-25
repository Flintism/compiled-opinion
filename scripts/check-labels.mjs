// Names, labels and navigation, checked across every page of out/: one URL, one label; titles and FAQs unique;
// the visible breadcrumb matches BreadcrumbList; the nav marks the current page and section.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { site } from '../data/site.ts';
import { loadPages } from './content.mjs';

const pages = loadPages();
const errors = [];
const warnings = [];
const bySlug = new Map(pages.map((p) => [p.slug, p]));
const decode = (s) => s.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();

// The header labels are fixed (specs: labels-and-titles).
const NAV = { 'how-to-learn-coding-online': 'Learn to code', reviews: 'Reviews', compare: 'Compare', tools: 'Tools', blog: 'Blog' };
const trail = (hub) => { const up = []; for (let at = hub; at && !up.includes(at); at = bySlug.get(at)?.fm.hub) up.unshift(at); return up; };
for (const [slug, label] of Object.entries(NAV)) {
  if (!site.nav.includes(slug)) errors.push(`site.nav is missing ${slug}`);
  if (bySlug.get(slug) && bySlug.get(slug).fm.short !== label) errors.push(`${slug}: short must be "${label}" (header label)`);
}

const shorts = new Map();
const titles = new Map();
const questions = new Map();
const BANNED_H2 = /^(introduction|overview|conclusion|summary|final thoughts|my verdict)$/i;
const BANNED_LINK = /^(click here|learn more|read more|buy now|get started|here)$/i;

for (const { fm, slug, file, body } of pages) {
  const fail = (m) => errors.push(`${file}: ${m}`);
  if (!fm.short) fail('short is required');
  else if (shorts.has(fm.short)) fail(`short "${fm.short}" duplicates ${shorts.get(fm.short)}`);
  else shorts.set(fm.short, file);
  if (titles.has(fm.title)) fail(`title duplicates ${titles.get(fm.title)}`);
  titles.set(fm.title, file);
  if (fm.title.length > 70) fail(`title is ${fm.title.length} characters (max 70)`);

  for (const { q } of fm.faq ?? []) {
    if (questions.has(norm(q))) fail(`FAQ "${q}" also on ${questions.get(norm(q))}: give each question one owner page`);
    questions.set(norm(q), file);
  }
  const h2s = [...body.matchAll(/^## (.+?)(?: \[#[\w-]+\])?$/gm)].map((m) => m[1].trim());
  if (fm.faq && h2s.filter((h) => h === 'FAQ').length !== 1) fail('pages with faq[] need exactly one "## FAQ" heading');
  if (!fm.faq && h2s.includes('FAQ')) fail('"## FAQ" heading without faq[] items');
  for (const h of h2s) {
    if (h.length > 60) fail(`H2 "${h}" is over 60 characters (it is a TOC entry)`);
    if (BANNED_H2.test(h)) fail(`H2 "${h}" is a banned bare heading`);
  }

  const html = readFileSync(path.join('out', slug, 'index.html'), 'utf8');
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  for (const [, id] of main.matchAll(/\sid="([^"]*-(?:39|x27|amp)-[^"]*)"/g)) fail(`heading id "${id}" carries an escaped character; give it a clean [#id]`);
  for (const [, text] of main.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) if (BANNED_LINK.test(decode(text))) fail(`link text "${decode(text)}" says nothing about its target`);

  // Paid posts: labelled above the headline and in the blog list, links marked, sponsor named on the disclosure page.
  if (fm.sponsor) {
    if (!(main.indexOf('Paid advertisement') < main.indexOf('<h1') && main.includes('Paid advertisement'))) fail('needs "Paid advertisement" above the H1');
    for (const [tag] of main.matchAll(/<a\b[^>]*href="https?:[^>]*>/g)) if (!/rel="sponsored nofollow noopener"/.test(tag)) fail(`paid link without rel="sponsored": ${tag}`);
    const list = readFileSync('out/blog/index.html', 'utf8');
    if (!list.slice(list.indexOf(`href="/${slug}/"`)).split('</a>')[0].includes('Paid advertisement')) fail('not labelled in the blog list');
    const disclosure = bySlug.get('disclosure').body;
    if (!disclosure.includes(fm.sponsor) || /No page is sponsored/.test(disclosure)) fail(`name ${fm.sponsor} on the disclosure page, and drop "No page is sponsored" there and on About`);
  }

  // Breadcrumb: visible trail = BreadcrumbList names = Home / hub short / page short.
  const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const listed = graph.find((n) => n['@type'] === 'BreadcrumbList')?.itemListElement.map((i) => i.name) ?? [];
  const expected = slug ? ['Home', ...trail(fm.hub).map((h) => bySlug.get(h)?.fm.short ?? h), fm.short] : ['Home'];
  if (listed.join(' / ') !== expected.join(' / ')) fail(`BreadcrumbList "${listed.join(' / ')}" should be "${expected.join(' / ')}"`);
  const crumbs = html.match(/<nav class="crumbs"[^>]*>([\s\S]*?)<\/nav>/);
  const visible = crumbs ? [...crumbs[1].matchAll(/<(?:a|span aria-current)[^>]*>([\s\S]*?)<\/(?:a|span)>/g)].map((m) => decode(m[1])) : ['Home'];
  if (visible.join(' / ') !== expected.join(' / ')) fail(`visible breadcrumb "${visible.join(' / ')}" should be "${expected.join(' / ')}"`);

  // Header nav: the page itself is aria-current="page", its hub "true", nothing else.
  const header = html.match(/<nav aria-label="Sections">([\s\S]*?)<\/nav>/)?.[1] ?? '';
  for (const [, href, current] of header.matchAll(/<a href="\/([\w-]*)\/"(?: aria-current="(\w+)")?/g)) {
    const want = href === slug ? 'page' : href === (trail(fm.hub)[0] ?? slug) ? 'true' : undefined;
    if (current !== want) fail(`header link /${href}/ has aria-current=${current ?? 'none'}, expected ${want ?? 'none'}`);
  }
  if (/\b(I|I'm|I've|my)\b/.test(body.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^---[\s\S]*?---/, '').replace(/\]\([^)]*\)/g, ']').replace(/"[^"\n]*"/g, '').replace(/[^.!?>\n]*\?/g, ''))) warnings.push(`${file}: first-person singular left (we are two co-authors)`);
}

for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`label checks passed for ${pages.length} pages`);
