import { readFileSync } from 'node:fs';
import path from 'node:path';

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (m, d, h, n) =>
  d || h ? String.fromCodePoint(parseInt(d || h, d ? 10 : 16)) : (NAMED[n.toLowerCase()] ?? m));
// Table cells get " · " between them and rows end with ". ", so excerpts don't run cells together.
const text = (html) => decode(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<\/t[dh]>\s*(?=<t[dh])/g, ' · ').replace(/<\/tr>/g, '. ').replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').replace(/ ([.·,;:])(?= |$)/g, (m, c) => (c === '·' ? m : c)).replace(/([.!?])\.(?= |$)/g, '$1').trim();
const CAP = 3000;

/** Search records from the original pages: one per course, and per article one for the intro plus one per h2/h3 section. */
export function buildRecords(root = path.join(process.cwd(), 'content/original')) {
  const index = JSON.parse(readFileSync(path.join(root, 'index.json'), 'utf8'));
  const records = [];
  for (const e of index) {
    if (e.type === 'course') {
      records.push({ id: e.u, type: 'course', u: e.u, t: e.t, h: '', d: e.d, x: `${e.d} ${e.k}` });
      continue;
    }
    if (e.type !== 'article') continue;
    const html = readFileSync(path.join(root, e.u === '/' ? 'index.html' : e.u.slice(1)), 'utf8');
    const main = html.match(/<main[\s\S]*<\/main>/)[0]
      .replace(/<details class="(?:changelog|tocbox)"[\s\S]*?<\/details>/g, '')
      .replace(/<aside class="slip"[\s\S]*?<\/aside>/g, '')
      .replace(/<div class="related[\s\S]*$/, '')
      .replace(/<a class="anchor"[\s\S]*?<\/a>/g, '');
    const [intro, ...sections] = main.split(/(?=<h[23][\s>])/);
    records.push({ id: e.u, type: 'article', u: e.u, t: e.t, h: '', x: `${e.d} ${e.k} ${text(intro)}`.slice(0, CAP) });
    let id = '';
    sections.forEach((s, n) => {
      const h = s.match(/^<h[23]([^>]*)>([\s\S]*?)<\/h[23]>/);
      if (!h) return;
      id = h[1].match(/\bid="([^"]+)"/)?.[1] ?? id;
      records.push({ id: `${e.u}~${n + 1}`, type: 'article', u: id ? `${e.u}#${id}` : e.u, t: e.t, h: text(h[2]), x: text(s.slice(h[0].length)).slice(0, CAP) });
    });
  }
  return records;
}
