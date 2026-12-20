// Pure matching code shared by the browser (bundled into /assets/minisearch.js) and scripts/check-search.mjs. No imports: the route strips `export`.
export const startHere = [
  { u: '/is-coddy-free.html', t: 'Is Coddy free?' },
  { u: '/coddy-plus-vs-pro.html', t: 'Coddy Plus vs Pro' },
  { u: '/coddy-courses.html', t: 'Course directory' },
  { u: '/guides.html', t: 'All guides' },
];

const STOP = new Set('a an and are can do does for how i if in is it its of on or the to what when which with you your my me much'.split(' '));
const TOKEN = /c\+\+|c#|[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/giu;
const tokenize = (s) => s.match(TOKEN) || [];
const processTerm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ'’]/g, '');

export const options = { idField: 'id', fields: ['t', 'h', 'x'], tokenize, processTerm };

export function makeIndex(MiniSearch, records) {
  const ms = new MiniSearch(options);
  ms.addAll(records);
  return { ms, byId: new Map(records.map((r) => [r.id, r])) };
}

const titleKey = (r) => tokenize(r.t).map(processTerm).join(' ');

function excerpt(rec, terms) {
  const x = rec.x;
  const hits = [...x.matchAll(TOKEN)].filter((m) => terms.has(processTerm(m[0])));
  // Open the window at the match that has the most different query words within reach.
  const spread = (h) => new Set(hits.filter((m) => m.index >= h.index && m.index < h.index + 150).map((m) => processTerm(m[0]))).size;
  const best = hits.reduce((b, h) => (spread(h) > spread(b) ? h : b), hits[0]);
  let start = best ? Math.max(0, best.index - 40) : 0;
  if (start > 0) start = x.indexOf(' ', start) + 1 || 0;
  let end = Math.min(x.length, start + 170);
  if (end < x.length) end = x.lastIndexOf(' ', end) > start ? x.lastIndexOf(' ', end) : end;
  const out = [];
  let at = start;
  for (const m of hits) {
    if (m.index < start || m.index + m[0].length > end) continue;
    if (m.index > at) out.push([x.slice(at, m.index), false]);
    out.push([m[0], true]);
    at = m.index + m[0].length;
  }
  if (at < end) out.push([x.slice(at, end), false]);
  if (start > 0) out.unshift(['… ', false]);
  if (end < x.length) out.push([' …', false]);
  return out;
}

/** Returns { mode: 'empty'|'exact'|'close'|'none', guides, courses, lead }. Work is capped: 80 characters, 8 words, 400 hits. */
export function search({ ms, byId }, raw) {
  const words = tokenize(raw.slice(0, 80)).slice(0, 8).map(processTerm);
  if (!words.length) return { mode: 'empty', guides: [], courses: [], lead: 'guides' };
  const kept = words.filter((w) => !STOP.has(w));
  const queries = kept.length ? kept : words;
  const phrase = words.join(' ');
  const base = {
    prefix: (t) => t.length > 2,
    boost: { t: 4, h: 2 },
    boostDocument: (id) => {
      const r = byId.get(id);
      return (titleKey(r) === phrase ? 10 : 1) * (r.h === 'FAQ' ? 0.3 : 1);
    },
  };
  const fuzzy = (t) => (t.length > 4 ? 0.34 : 0);
  const run = (combineWith, o) => ms.search({ combineWith, queries }, { ...base, ...o });
  let hits = run('AND');
  let mode = 'exact';
  if (!hits.length) { hits = run('AND', { fuzzy }); mode = 'close'; }
  if (!hits.length) hits = run('OR');
  if (!hits.length) return { mode: 'none', guides: [], courses: [], lead: 'guides', words };

  const pages = new Map();
  const courses = [];
  for (const hit of hits.slice(0, 400)) {
    const rec = byId.get(hit.id);
    if (rec.type === 'course') { courses.push({ u: rec.u, t: rec.t, d: rec.d, score: hit.score }); continue; }
    const page = rec.u.split('#')[0];
    if (!pages.has(page)) pages.set(page, { first: hit, section: null });
    const p = pages.get(page);
    // A section counts only when a query word matched its own heading or text, not just the page title.
    if (rec.h && !p.section && Object.values(hit.match).some((f) => f.includes('h') || f.includes('x'))) p.section = hit;
  }
  const guides = [...pages].map(([page, { first, section }]) => {
    const pick = section || first;
    const rec = byId.get(section ? section.id : page);
    return { u: rec.u, t: rec.t, h: rec.h, ex: excerpt(rec, new Set(pick.terms)), score: first.score };
  });
  const lead = courses.length && (!guides.length || courses[0].score > guides[0].score) ? 'courses' : 'guides';
  return { mode, guides, courses, lead, words };
}
