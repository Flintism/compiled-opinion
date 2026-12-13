import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// The exact release used by the original site. No network access is necessary.
const revision = '7777c03ee15008e5e807b932c32d3e00973090f2';
const files = execFileSync('git', ['ls-tree', '-r', '--name-only', revision], { encoding: 'utf8' }).trim().split('\n');
function read(file) {
  return execFileSync('git', ['show', `${revision}:${file}`]);
}
function write(file, contents) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

const index = JSON.parse(read('assets/search-index.json').toString('utf8'));
const indexed = new Set(index.map((entry) => entry.u));
const pages = files.filter((file) => /^(?:courses\/)?[\w-]+\.html$/.test(file));
for (const file of pages) {
  const html = read(file);
  write(`content/original/${file}`, html);
  const u = file === 'index.html' ? '/' : `/${file}`;
  if (!indexed.has(u)) {
    const t = html.toString('utf8').match(/<title>([^<]+)<\/title>/)?.[1] ?? file;
    index.push({ u, t, d: '', k: '', type: 'unlisted' });
  }
}
for (const file of files.filter((name) => /^assets\/[\w./-]+$/.test(name))) {
  // This script also controls theme, the progress bar, and the mobile CTA.
  // The original has no analytics provider loaded; make the sender a no-op.
  if (file === 'assets/metrics.js') {
    const js = read(file).toString('utf8');
    const source = js.replace(/  const KEEP =[^\n]+\n  function send\(name, params\) \{[\s\S]*?\n  \}/, '  function send() {}');
    if (source === js) throw new Error('Check the original theme script before importing');
    write(`public/${file}`, source);
  } else if (file !== 'assets/search-index.json') {
    write(`public/${file}`, read(file));
  }
}
write('content/original/index.json', `${JSON.stringify(index, null, 2)}\n`);
console.log(`Imported ${pages.length} original documents, including ${pages.filter((file) => file.startsWith('courses/')).length} course pages.`);
