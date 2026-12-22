// One-off migration helper: content/original/<page>.html -> content/pages/<new-slug>.mdx (rough draft; step 1 finishes by hand).
// Usage: node scripts/html-to-mdx.mjs is-coddy-free.html [...]   |   node scripts/html-to-mdx.mjs --all
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import domino from '@mixmark-io/domino';
import TurndownService from 'turndown';
import { gfm } from '@joplin/turndown-plugin-gfm';
import GithubSlugger from 'github-slugger';
import { stringify } from 'yaml';

const ORIG = 'content/original';
const GOLD = new Set(['index', 'coddy-review', 'disclosure']);
const SKIP_PAGES = new Set(['tools', '404']);
const OLD_ORIGIN = /^https?:\/\/(?:www\.)?compiledopinion\.com/;

const C = (slug, type, hub, primary, products, related) => ({ slug, type, hub, primary, products, related });
const CODDY = ['coddy'];
// Spec tables (phase2-port.md): old file -> new slug, type, hub, primaryProduct, products, related[] slugs.
export const MAP = {
  'is-coddy-free': C('is-coddy-free', 'guide', 'coddy-review', 'coddy', CODDY, ['coddy-finish-date-calculator', 'coddy-plus-vs-pro', 'coddy-review']),
  'coddy-plus-vs-pro': C('coddy-plus-vs-pro', 'guide', 'coddy-review', 'coddy', CODDY, ['coddy-finish-date-calculator', 'coddy-price-history', 'is-coddy-free']),
  'coddy-price-history': C('coddy-price-history', 'guide', 'coddy-review', 'coddy', CODDY, ['coddy-plus-vs-pro', 'coddy-claims', 'coddy-finish-date-calculator']),
  'coddy-claims': C('coddy-claims', 'guide', 'coddy-review', 'coddy', CODDY, ['coddy-review', 'coddy-courses', 'are-coding-certificates-worth-it']),
  'coddy-courses': C('coddy-courses', 'hub', 'coddy-review', 'coddy', CODDY, ['coddy-finish-date-calculator', 'is-coddy-good-for-python', 'coddy-plus-vs-pro']),
  'finish-date': C('coddy-finish-date-calculator', 'tool', 'coddy-review', 'coddy', CODDY, ['coddy-plus-vs-pro', 'is-coddy-free', 'coddy-courses']),
  'is-coddy-good-for-python': C('is-coddy-good-for-python', 'guide', 'coddy-review', 'coddy', CODDY, ['how-long-to-learn-python', 'best-free-python-apps', 'coddy-courses']),
  'coddy-alternatives': C('coddy-alternatives', 'alternatives', null, null, CODDY, ['coddy-vs-mimo', 'coddy-vs-codecademy', 'how-to-learn-coding-online']),
  'coddy-vs-mimo': C('coddy-vs-mimo', 'comparison', 'coddy-alternatives', null, CODDY, ['coddy-alternatives', 'duolingo-for-coding', 'coddy-plus-vs-pro']),
  'coddy-vs-codecademy': C('coddy-vs-codecademy', 'comparison', 'coddy-alternatives', null, CODDY, ['coddy-alternatives', 'are-coding-certificates-worth-it', 'is-coddy-free']),
  'duolingo-for-coding': C('duolingo-for-coding', 'comparison', 'coddy-alternatives', null, CODDY, ['coddy-vs-mimo', 'how-long-to-learn-python', 'coddy-review']),
  'how-to-learn-coding-online': C('how-to-learn-coding-online', 'guide', null, null, CODDY, ['how-long-to-learn-python', 'learn-to-code-with-ai', 'coddy-alternatives']),
  'how-long-to-learn-python': C('how-long-to-learn-python', 'guide', 'how-to-learn-coding-online', 'coddy', CODDY, ['is-coddy-good-for-python', 'coddy-finish-date-calculator', 'best-free-python-apps']),
  'best-free-python-apps': C('best-free-python-apps', 'alternatives', 'how-to-learn-coding-online', null, CODDY, ['is-coddy-good-for-python', 'coddy-vs-mimo', 'how-long-to-learn-python']),
  'learn-to-code-with-ai': C('learn-to-code-with-ai', 'guide', 'how-to-learn-coding-online', 'coddy', CODDY, ['how-to-learn-coding-online', 'coddy-plus-vs-pro', 'coddy-claims']),
  'are-coding-certificates-worth-it': C('are-coding-certificates-worth-it', 'guide', 'how-to-learn-coding-online', null, CODDY, ['coddy-vs-codecademy', 'coddy-claims', 'how-to-learn-coding-online']),
  guides: C('guides', 'hub', null, null, [], null),
  ...Object.fromEntries(['about', 'contact', 'advertise', 'privacy', 'terms'].map((p) => [p, C(p, 'legal', null, null, [], null)])),
};
// old page -> new URL, for internal link rewriting (tools -> calculator; index/disclosure/review keep their slugs)
const URL_OF = { index: '/', tools: '/coddy-finish-date-calculator/', disclosure: '/disclosure/', 'coddy-review': '/coddy-review/', 404: '/' };
for (const [old, m] of Object.entries(MAP)) URL_OF[old] = `/${m.slug}/`;

const warnings = [];
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);
const cls = (n) => n?.getAttribute?.('class') ?? '';
const has = (n, c) => !!n?.classList?.contains(c);
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const text = (n) => norm(n.textContent);
const clean = (s) => s.replace(/\*\//g, '* /'); // for MDX comments

/** Rewrite one internal href from the old site to the new URLs. Returns the href unchanged for non-site links. */
export function rewriteHref(href, page = '?') {
  if (!href) return href;
  const h = href.replace(OLD_ORIGIN, '') || '/';
  if (/^(?:[a-z]+:|#|\/assets\/)/i.test(h)) return href;
  const [, pathPart, query = '', frag] = h.match(/^([^?#]*)(\?[^#]*)?(?:#(.*))?$/);
  const m = pathPart.replace(/^\/+/, '').match(/^(?:(courses)\/)?([\w-]+)\.html$/) ?? (pathPart === '/' || pathPart === '' ? ['', '', 'index'] : null);
  if (!m) return href;
  const hash = `${query}${frag ? `#${frag}` : ''}`;
  if (m[1] === 'courses') return `/coddy-courses/${query}#${m[2]}`;
  if (!URL_OF[m[2]]) { warn(page, `link to unknown page ${href}`); return href; }
  return URL_OF[m[2]] + hash;
}

// Fragments other pages (or the same page) link to: those heading ids must survive the port.
const referenced = {};
function scanReferences(files) {
  for (const f of files) {
    const html = readFileSync(`${ORIG}/${f}`, 'utf8').replace(/<details class="tocbox">[\s\S]*?<\/details>/g, '');
    const self = f.replace(/\.html$/, '');
    for (const [, h] of html.matchAll(/href="([^"]*#[^"]+)"/g)) {
      const [p, frag] = h.replace(OLD_ORIGIN, '').split('#');
      const target = p === '' ? self : p.replace(/^\/+|\.html$/g, '');
      (referenced[target] ??= new Set()).add(frag);
    }
  }
}

const merchant = (u) => /^(?:www\.)?coddy\.tech$/.test(u.hostname);

// domino's query results and .children are array-likes without an iterator.
const $$ = (n, sel) => Array.from(n.querySelectorAll(sel));

/** Convert one old HTML file. Returns { slug, mdx, notes }. */
export function convert(file) {
  const old = file.replace(/\.html$/, '');
  const meta = MAP[old];
  const page = old;
  const html = readFileSync(`${ORIG}/${file}`, 'utf8');
  const doc = domino.createDocument(html);
  const main = doc.querySelector('main#content') ?? doc.querySelector('main');
  const notes = [];
  const note = (s) => { notes.push(s); warn(page, s); };
  let linkN = 0;
  const placementBase = meta.slug.replace(/[^a-z0-9]+/g, '-').slice(0, 24).replace(/-$/, '');
  const placed = new Map(); // a node is converted twice (nested turndown calls), so key by node
  const placement = (kind, node) => placed.get(node) ?? (placed.set(node, `${placementBase}-${kind}${++linkN}`.slice(0, 40)), placed.get(node));

  // ---- frontmatter sources
  const ld = [...$$(doc, 'script[type="application/ld+json"]')].map((s) => { try { return JSON.parse(s.textContent); } catch { return null; } }).filter(Boolean);
  const article = ld.find((j) => j.datePublished) ?? {};
  const h1 = main.querySelector('h1');
  const title = text(h1);
  const lede = main.querySelector('header.pagehead p.lede');
  const proof = main.querySelector('p.proofline');
  const rawTitle = (doc.querySelector('title')?.textContent ?? title).replace(/\s*[|–-]\s*Compiled Opinion\s*$/, '');
  let seoTitle = rawTitle.replace(/\s*\((?:[A-Z][a-z]{2} )?20\d\d\)/g, '').replace(/\s*[:|-]?\s*20\d\d\s*$/, '').trim();
  if (seoTitle.length > 60) seoTitle = seoTitle.slice(0, 61).replace(/\s+\S*$/, '').replace(/[\s:,;|-]+$/, '');
  const titleWords = new Set(title.toLowerCase().match(/[a-z0-9]{4,}/g));
  if (!(seoTitle.toLowerCase().match(/[a-z0-9]{4,}/g) ?? []).some((w) => titleWords.has(w))) { seoTitle = title.slice(0, 60); note('seoTitle fell back to the H1'); }
  let description = norm(doc.querySelector('meta[name="description"]')?.getAttribute('content') ?? '');
  if (description.length > 160) { description = description.slice(0, 160).replace(/\s+\S*$/, '').replace(/[\s,;:-]+$/, ''); note(`meta description cut to ${description.length} chars`); }
  if (description.length < 120) note(`meta description is ${description.length} chars (<120); padded with placeholder`);
  if (description.length < 120) description = `${description} ${'TODO(step1): lengthen this description to 120-160 characters.'}`.slice(0, 160).padEnd(120, '.');

  // changelog
  const changelog = [...$$(main, 'details.changelog li')].map((li) => {
    const t = li.querySelector('time');
    const date = t?.getAttribute('datetime') ?? '';
    return { date, text: norm(li.textContent.replace(t?.textContent ?? '', '')) };
  }).filter((c) => /^\d{4}-\d\d-\d\d$/.test(c.date)).sort((a, b) => (a.date < b.date ? 1 : -1));
  const published = article.datePublished ?? changelog.at(-1)?.date ?? '2026-12-02';
  const modified = changelog[0]?.date ?? article.dateModified ?? published;
  if (!changelog.length) notes.push('no changelog on the old page');

  // related[]: keep the old "why" where the old page linked to that target
  const oldWhy = {};
  for (const a of $$(main, '.related .relatedlinks a')) {
    const m = rewriteHref(a.getAttribute('href'), page).match(/^\/([\w-]+)\/$/);
    if (m) oldWhy[m[1]] = text(a.querySelector('.g-meta') ?? a);
  }
  const related = meta.related?.map((slug) => ({ slug, why: oldWhy[slug] ?? 'TODO(step1): short reason' }));

  // ---- strip chrome / pull out parts
  const drop = (sel) => $$(main, sel).forEach((n) => n.parentNode?.removeChild(n));
  const proofText = proof ? text(proof) : '';
  drop('header.pagehead, details.tocbox, .related, details.changelog, p.updated, p.disclosure, p.proofline, .mobilecta, .progress, nav.topic-jumps, .cidx-wrap, .cidx-picks');
  if (!lede) notes.push('no .lede paragraph under the H1');

  // FAQ: h2 "FAQ" followed by h3/p pairs (or details.faqitem), until the next h2 or a slip/receipt block
  let faq = [];
  const faqH2 = [...$$(main, 'h2')].find((h) => /faq|frequently asked/i.test(h.id + text(h)));
  const faqDroppedQs = [];
  if (faqH2) {
    const sibs = [];
    for (let n = faqH2.nextElementSibling; n && n.nodeName !== 'H2' && !has(n, 'slip') && !has(n, 'changelog'); n = n.nextElementSibling) sibs.push(n);
    const items = [];
    const boldQs = !sibs.some((n) => n.nodeName === 'H3'); // some pages write "<p><strong>Question?</strong> Answer</p>"
    for (const n of sibs) {
      if (boldQs && n.nodeName === 'P' && n.firstChild?.nodeName === 'STRONG') {
        const rest = n.cloneNode(true); rest.removeChild(rest.firstChild);
        items.push({ q: text(n.firstChild), parts: [rest] });
      } else if (n.nodeName === 'H3') items.push({ q: text(n), parts: [] });
      else if (has(n, 'faqitem') || has(n, 'faqcard')) {
        for (const d of n.matches?.('details') ? [n] : $$(n, 'details')) items.push({ q: text(d.querySelector('summary')), parts: [...Array.from(d.children)].filter((c) => c.nodeName !== 'SUMMARY') });
      } else if (items.length) items.at(-1).parts.push(n);
      else note(`FAQ: content before the first h3 is not a Q/A pair: ${clean(text(n)).slice(0, 80)}`);
    }
    const inline = (n) => [...n.childNodes].map((c) => {
      if (c.nodeType === 3) return c.textContent;
      if (c.nodeName === 'A') {
        const href = c.getAttribute('href') ?? '';
        const out = rewriteHref(href, page);
        return out.startsWith('/') ? `[${text(c)}](${out})` : text(c);
      }
      return inline(c);
    }).join('');
    faq = items.map(({ q, parts }) => ({ q, a: norm(parts.map((p) => (p.nodeName === 'UL' || p.nodeName === 'OL' ? [...Array.from(p.children)].map((li) => inline(li)).join('; ') : inline(p))).join(' ')) }));
    const bad = faq.filter((f) => !f.a);
    if (bad.length) note(`FAQ: ${bad.length} question(s) with no answer extracted: ${bad.map((b) => b.q).join(' | ')}`);
    faq = faq.filter((f) => f.a);
    if (faq.length > 6) { faqDroppedQs.push(...faq.slice(6).map((f) => f.q)); note(`FAQ has ${faq.length} items; kept the first 6, dropped: ${faqDroppedQs.join(' | ')}`); faq = faq.slice(0, 6); }
    sibs.forEach((n) => n.parentNode.removeChild(n));
    if (faq.length < 3) {
      note(`FAQ extraction found ${faq.length} usable Q/A pairs (need 3-6): faq omitted from frontmatter and the FAQ heading removed`);
      faqH2.parentNode.removeChild(faqH2);
    } else {
      const marker = doc.createElement('p');
      marker.textContent = '@@FAQ@@';
      faqH2.parentNode.insertBefore(marker, faqH2.nextSibling);
    }
  } else notes.push('no FAQ section found on the old page');

  // unmapped markup report
  const KNOWN = new Set('verdict keynums keynum kn-value kn-label kn-source claim claims claims-grid claim-says claim-where claim-saw claim-foot claim-who vchip vchip-good vchip-warn vchip-bad vchip-neutral slip rc-head rc-title stamp-check tablewrap cta anchor surprise datastamp handoff guidecards guidecard g-title g-meta calclink cl-ico cl-text fitbox fit-yes fit-no fit-h diagram chart shotframe chrome badge badge-accent compact-links compact-meta course-icon statline fulltable catgroup receipt receipt-body lede num ttl lbl grp bar bar-alt dot-on dot-off tool-links claims-key'.split(' '));
  const unknown = new Set();
  for (const el of $$(main, '[class]')) for (const c of cls(el).split(/\s+/).filter(Boolean)) if (!KNOWN.has(c)) unknown.add(`${el.nodeName.toLowerCase()}.${c}`);
  if (unknown.size) note(`unmapped classes (converted as plain markup): ${[...unknown].join(', ')}`);

  // ---- turndown
  const slugger = new GithubSlugger();
  const refs = referenced[old] ?? new Set();
  const seenIds = new Set();
  const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced', bulletListMarker: '-', br: '<br />', emDelimiter: '*' });
  td.use(gfm);
  const baseEscape = td.escape.bind(td);
  td.escape = (s) => baseEscape(s).replace(/[{}<]/g, '\\$&'); // MDX treats { and < as syntax
  const mdInline = (n) => td.turndown(n).replace(/\s*\n+\s*/g, ' ').trim();
  // JSX attribute strings have no backslash escapes, so anything awkward goes in an expression
  const jstr = (s) => (/^[^"\\{}<&]*$/.test(s) ? `"${s}"` : `{${JSON.stringify(s)}}`);

  // inline content -> JSX children, for component props that hold links (Claim)
  const jsx = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) { const t = c.textContent.replace(/\s+/g, ' '); return /^[^{}<>&\\]*$/.test(t) ? t : `{${JSON.stringify(t)}}`; }
    const inner = jsx(c);
    if (c.nodeName === 'A') return linkJsx(c, inner);
    if (/^(STRONG|B)$/.test(c.nodeName)) return `<strong>${inner}</strong>`;
    if (/^(EM|I)$/.test(c.nodeName)) return `<em>${inner}</em>`;
    if (c.nodeName === 'CODE') return `<code>${inner}</code>`;
    return inner;
  }).join('');
  const prop = (n) => {
    if (!n) return '""'; const j = jsx(n).trim(); return /<|\{/.test(j) ? `{<>${j}</>}` : jstr(norm(n.textContent)); };

  function coddyLink(a) {
    let u; try { u = new URL(a.getAttribute('href')); } catch { return null; }
    if (!merchant(u)) return null;
    const isCta = has(a, 'cta');
    if (/^\/(landing|onboard)\b/.test(u.pathname) || isCta || (u.pathname === '/' && isCta)) return { kind: 'aff', path: u.pathname + (u.pathname === '/' ? '' : ''), isCta };
    return { kind: 'src', url: `https://coddy.tech${u.pathname === '/' ? '/' : u.pathname}` };
  }
  function linkJsx(a, inner) {
    const href = a.getAttribute('href') ?? '';
    const c = coddyLink(a);
    if (c?.kind === 'aff') return `<AffiliateLink${c.isCta ? ' className="cta"' : ''} product="coddy" placement="${placement(c.isCta ? 'cta' : 'link', a)}" href="${c.path}">${inner}</AffiliateLink>`;
    if (c?.kind === 'src') return `<Source href="${c.url}">${inner}</Source>`;
    return `<a href="${rewriteHref(href, page)}">${inner}</a>`;
  }

  td.addRule('skip', {
    filter: (n) => /^(?:script|style|svg|button|input|select|textarea|label|output|nav)$/i.test(n.nodeName) || n.hasAttribute?.('hidden') || has(n, 'anchor') || has(n, 'mobilecta'),
    replacement: () => '',
  });
  td.addRule('diagram', {
    filter: (n) => n.nodeName === 'FIGURE' && (has(n, 'diagram') || has(n, 'shotframe')),
    replacement: (_, n) => {
      const label = n.querySelector('svg')?.getAttribute('aria-label') ?? n.querySelector('img')?.getAttribute('alt') ?? '';
      note(`dropped a ${has(n, 'shotframe') ? 'screenshot' : 'SVG diagram'}: ${label.slice(0, 90)}`);
      return `\n\n{/* TODO(step1): ${has(n, 'shotframe') ? 'screenshot' : 'diagram'} not ported. ${clean(norm(label))}${has(n, 'shotframe') ? ` Caption: ${clean(text(n.querySelector('figcaption') ?? n))}` : ''} */}\n\n`;
    },
  });
  td.addRule('calc', {
    filter: (n) => n.hasAttribute?.('data-calc') || (n.nodeName === 'SECTION' && has(n, 'calc')),
    replacement: () => { note('calculator markup dropped (phase 3)'); return '\n\n{/* TODO(phase 3): calculator */}\n\n'; },
  });
  td.addRule('heading', {
    filter: ['h2', 'h3', 'h4'],
    replacement: (content, n) => {
      const t = content.replace(/\s*\n+\s*/g, ' ').trim();
      const own = n.getAttribute('id');
      const auto = slugger.slug(text(n));
      if (own && seenIds.has(own)) note(`duplicate heading id "${own}"`);
      if (own) seenIds.add(own);
      const keep = own && own !== auto && refs.has(own);
      return `\n\n${'#'.repeat(+n.nodeName[1])} ${t}${keep ? ` [#${own}]` : ''}\n\n`;
    },
  });
  td.addRule('link', {
    filter: (n) => n.nodeName === 'A' && n.hasAttribute('href') && !has(n, 'anchor') && !n.querySelector('.g-title') && !has(n, 'calclink'),
    replacement: (content, a) => {
      const href = a.getAttribute('href');
      const c = coddyLink(a);
      if (c) return linkJsx(a, content);
      if (/^https?:\/\/(?:www\.)?(?:scrimba|udemy)\.com|trk\.udemy/.test(href)) { note(`merchant link needs manual handling: ${href}`); return `${content} {/* TODO(step1): ${clean(href)} */}`; }
      const out = rewriteHref(href, page);
      return `[${content}](${out.replace(/[()]/g, encodeURIComponent)})`;
    },
  });
  td.addRule('card', {
    filter: (n) => n.nodeName === 'A' && !!n.querySelector('.g-title'),
    replacement: (_, n) => {
      const t = text(n.querySelector('.g-title'));
      const rest = norm(n.textContent.replace(n.querySelector('.g-title').textContent, ''));
      return `\n- [${t}](${rewriteHref(n.getAttribute('href'), page)})${rest ? `: ${rest}` : ''}\n`;
    },
  });
  td.addRule('calclink', {
    filter: (n) => n.nodeName === 'A' && has(n, 'calclink'),
    replacement: (_, n) => `\n\n[**${text(n.querySelector('b') ?? n)}**](${rewriteHref(n.getAttribute('href'), page)}): ${text(n.querySelector('.cl-text > span') ?? n)}\n\n`,
  });
  td.addRule('compactMeta', { filter: (n) => has(n, 'compact-meta'), replacement: (c) => ` (${c})` });
  td.addRule('verdict', {
    filter: (n) => n.nodeName === 'DIV' && has(n, 'verdict'),
    replacement: (_, n) => {
      const h = n.querySelector('h2');
      const t = h ? text(h) : 'Short answer';
      if (h) h.parentNode.removeChild(h);
      const body = td.turndown(n).trim();
      return `\n\n<Verdict${t === 'Short answer' ? '' : ` title=${jstr(t)}`}>\n\n${body}\n\n</Verdict>\n\n`;
    },
  });
  td.addRule('keynums', {
    filter: (n) => n.nodeName === 'SECTION' && has(n, 'keynums'),
    replacement: (_, n) => {
      const parts = [...Array.from(n.children)].map((c) => {
        if (has(c, 'keynum')) return `<KeyNum value=${jstr(text(c.querySelector('.kn-value')))}>${mdInline(c.querySelector('.kn-label'))}</KeyNum>`;
        return `<p className="${cls(c)}">${mdInline(c)}</p>`;
      });
      return `\n\n<KeyNums>\n${parts.join('\n')}\n</KeyNums>\n\n`;
    },
  });
  td.addRule('claim', {
    filter: (n) => n.nodeName === 'ARTICLE' && has(n, 'claim'),
    replacement: (_, n) => {
      const q = (s) => n.querySelector(s);
      const clone = (el) => { if (!el) return null; const c = el.cloneNode(true); $$(c, '.claim-who').forEach((w) => w.parentNode.removeChild(w)); return c; };
      for (const w of $$(n, '.claim-who')) if (!/^(Coddy says|I saw|We saw)$/.test(text(w))) note(`claim label "${text(w)}" is hardcoded as "Coddy says"/"We saw" in <Claim>`);
      for (const k of ['says', 'where', 'saw', 'foot']) if (!q(`.claim-${k}`) && k !== 'foot') note(`claim without .claim-${k}`);
      const chip = q('.vchip');
      const tone = (cls(chip).match(/vchip-(good|warn|bad|neutral)/) ?? [])[1] ?? 'neutral';
      const foot = q('.claim-foot');
      const footMd = foot ? (() => { const f = clone(foot); $$(f, '.vchip').forEach((w) => w.parentNode.removeChild(w)); return td.turndown(f).trim(); })() : '';
      return `\n\n<Claim says=${prop(clone(q('.claim-says')))} where=${prop(q('.claim-where'))} saw=${prop(clone(q('.claim-saw')))} tone="${tone}" label=${jstr(chip ? text(chip) : 'TODO(step1): verdict label')}>\n${footMd ? `\n${footMd}\n\n` : ''}</Claim>\n\n`;
    },
  });
  td.addRule('slip', {
    filter: (n) => n.nodeName === 'ASIDE' && has(n, 'slip'),
    replacement: (_, n) => `\n\n<Receipt rows={[\n${[...$$(n, 'dl > div')].map((d) => `  [${JSON.stringify(text(d.querySelector('dt')))}, ${JSON.stringify(text(d.querySelector('dd')))}],`).join('\n')}\n]} />\n\n`,
  });
  const tableOut = (tbl, caption) => {
    const cells = (tag) => [...$$(tbl, tag)].forEach((c) => c.setAttribute('data-md', mdInline(c)));
    cells('th'); cells('td');
    const rows = (sec) => sec ? `<${sec.nodeName.toLowerCase()}>\n${[...$$(sec, 'tr')].map((tr) => `<tr>${[...Array.from(tr.children)].map((c) => `<${c.nodeName.toLowerCase()}>${c.getAttribute('data-md')}</${c.nodeName.toLowerCase()}>`).join('')}</tr>`).join('\n')}\n</${sec.nodeName.toLowerCase()}>` : '';
    const head = tbl.querySelector('thead'); const bodies = [...$$(tbl, 'tbody')];
    let body = bodies.map(rows).join('\n');
    if (!head && !bodies.length) body = rows(tbl);
    return `\n\n<Table caption=${jstr(caption)}>\n${rows(head)}\n${body}\n</Table>\n\n`.replace(/\n\n\n+/g, '\n\n');
  };
  td.addRule('table', {
    filter: (n) => n.nodeName === 'TABLE' || (n.nodeName === 'DIV' && has(n, 'tablewrap')),
    replacement: (_, n) => {
      const tbl = n.nodeName === 'TABLE' ? n : n.querySelector('table');
      const cap = tbl.querySelector('caption');
      const caption = cap ? text(cap) : (n.getAttribute?.('aria-label') ?? '') || 'Table';
      if (cap) cap.parentNode.removeChild(cap);
      return tableOut(tbl, caption);
    },
  });
  td.addRule('surprise', {
    filter: (n) => n.nodeName === 'DIV' && has(n, 'surprise'),
    replacement: (c) => `\n\n<div className="surprise" role="note">\n\n${c.trim()}\n\n</div>\n\n`,
  });
  td.addRule('plainClassP', {
    filter: (n) => n.nodeName === 'P' && (has(n, 'kn-source') || has(n, 'datastamp') || has(n, 'handoff') || has(n, 'pricenote')),
    replacement: (c, n) => `\n\n<p className="${cls(n)}">${c.replace(/\s*\n+\s*/g, ' ').trim()}</p>\n\n`,
  });
  td.addRule('statline', { filter: (n) => has(n, 'statline'), replacement: (c) => `\n\n<p className="statline">${c.replace(/\s*\n+\s*/g, ' ').trim()}</p>\n\n` });
  td.addRule('fit', {
    filter: (n) => n.nodeName === 'DIV' && (has(n, 'fit-yes') || has(n, 'fit-no')),
    replacement: (_, n) => {
      const h = text(n.querySelector('.fit-h'));
      n.querySelector('.fit-h').parentNode.removeChild(n.querySelector('.fit-h'));
      const body = td.turndown(n).trim();
      const m = h.match(/^Pick (.+) if$/);
      return m ? `\n\n<PickIf name=${jstr(m[1])}>\n\n${body}\n\n</PickIf>\n\n` : `\n\n### ${h}\n\n${body}\n\n`;
    },
  });
  td.addRule('cta', {
    filter: (n) => n.nodeName === 'A' && has(n, 'cta') && !coddyLink(n),
    replacement: (c, a) => { note(`.cta link is not a Coddy link: ${a.getAttribute('href')}`); return `[${c}](${rewriteHref(a.getAttribute('href'), page)})`; },
  });
  // details/summary (course groups, receipts): keep the summary as a bold line, the rest flows
  td.addRule('summary', { filter: 'summary', replacement: (c) => `\n\n**${c.trim()}**\n\n` });
  td.addRule('detailsWrap', { filter: ['details'], replacement: (c) => `\n\n${c.trim()}\n\n` });
  td.addRule('img', { filter: 'img', replacement: (_, n) => { note(`image dropped: ${n.getAttribute('src')}`); return ''; } });

  const ledeMd = lede ? `<Answer>${mdInline(lede)}</Answer>` : '{/* TODO(step1): no lede on the old page */}';
  let body = td.turndown(main).trim();
  body = body.replace('@@FAQ@@', '<Faq />');
  const comments = [];
  if (proofText) comments.push(`{/* TODO(step1): proof line dropped from the old page head (move its facts into the body or changelog): ${clean(proofText)} */}`);
  if (faqDroppedQs.length) comments.push(`{/* TODO(step1): FAQ questions dropped to fit the 6-question limit: ${clean(faqDroppedQs.join(' | '))} */}`);

  const fm = {
    type: meta.type,
    title,
    seoTitle,
    description,
    datePublished: published,
    dateModified: modified,
    ...(changelog.length ? { changelog } : {}),
    authors: ['yassine', 'saad'],
    ...(meta.hub ? { hub: meta.hub } : {}),
    ...(related ? { related } : {}),
    ...(meta.products.length ? { products: meta.products } : {}),
    ...(meta.primary ? { primaryProduct: meta.primary } : {}),
    ...(faq.length >= 3 ? { faq } : {}),
  };
  const yaml = stringify(fm, { lineWidth: 0, defaultStringType: 'QUOTE_DOUBLE', defaultKeyType: 'PLAIN' });
  const mdx = `---\n${yaml}---\n\n${[...comments, ledeMd].join('\n\n')}\n\n${body}\n`.replace(/\n[ \t]+\n/g, '\n\n').replace(/\n{3,}/g, '\n\n');
  return { slug: meta.slug, mdx, notes };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const all = readdirSync(ORIG).filter((f) => f.endsWith('.html'));
  const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const force = process.argv.includes('--force'); // without it, never clobber a draft someone is hand-editing
  const files = process.argv.includes('--all') ? all : args.map((a) => a.replace(/^.*\//, '').replace(/(\.html)?$/, '.html'));
  scanReferences(all);
  for (const f of files) {
    const old = f.replace(/\.html$/, '');
    if (GOLD.has(old) || SKIP_PAGES.has(old) || !MAP[old]) { console.error(`skip ${f}`); continue; }
    const { slug, mdx } = convert(f);
    const out = `content/pages/${slug}.mdx`;
    if (existsSync(out) && !force) { console.error(`exists, use --force: ${out}`); continue; }
    writeFileSync(out, mdx);
    console.log(`wrote ${out}`);
  }
  if (warnings.length) console.error(`\nWarnings:\n${warnings.map((w) => `  ${w}`).join('\n')}`);
}
