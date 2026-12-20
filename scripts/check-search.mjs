import assert from 'node:assert/strict';
import MiniSearch from 'minisearch';
import { buildRecords } from '../lib/search-index.mjs';
import { makeIndex, search, startHere } from '../lib/search-core.mjs';

const records = buildRecords();
const index = makeIndex(MiniSearch, records);
const routes = new Set(records.map(({ u }) => u.split('#')[0]));
for (const { u } of startHere) assert.ok(routes.has(u), `start-here page missing: ${u}`);
assert.ok(records.every(({ x, h, t }) => !/&(?:#\d+|[a-z]+);/i.test(x + h + t)), 'undecoded entity in a record');
assert.ok(!records.some(({ x }) => /What changed on this page|The receipt|Continue with/.test(x)), 'changelog, receipt or related cards leaked into records');

const run = (q) => search(index, q);
const page = (r, u) => r.guides.find((g) => g.u.split('#')[0] === u);
const names = (r) => r.guides.map((g) => `${g.t} > ${g.h}`).join('\n');

for (const [q, re] of [
  ['refund', /refund/i],
  ['cancel', /cancel/i],
  ['offline', /offline/i],
  ['lifetime', /lifetime/i],
  ['bugsy', /bugsy/i],
  ['family plan', /family/i],
  ['how much does it cost', /cost|price|pay/i],
  ['does coddy work offline', /offline/i],
]) {
  const r = run(q);
  assert.equal(r.mode, 'exact', `${q}: expected an exact match`);
  assert.ok(r.guides.length, `${q}: no guides`);
  const top = r.guides[0];
  assert.match(`${top.t} ${top.h} ${top.ex.map((p) => p[0]).join('')}`, re, `${q}: top guide does not mention it\n${names(r)}`);
  assert.ok(r.guides.some((g) => g.ex.some(([, mark]) => mark)), `${q}: no highlighted excerpt`);
  assert.ok(r.guides.every((g) => g.u.startsWith('/')), `${q}: bad link`);
}
assert.ok(run('refund').guides.some((g) => g.u.includes('#')), 'refund: results should deep-link to a section');

for (const [q, word] of [['pyhton', 'Python'], ['javascrpt', 'JavaScript']]) {
  const r = run(q);
  assert.equal(r.mode, 'close', `${q}: expected close matches`);
  assert.ok(r.courses.some((c) => c.t === word), `${q}: ${word} course not found`);
}

const java = run('java');
assert.equal(java.mode, 'exact');
assert.equal(java.courses[0].t, 'Java', 'java: the Java course must be first');
assert.equal(java.lead, 'courses', 'java: courses should lead');
assert.equal(run('c++ ').courses[0]?.t, 'C++');
assert.equal(run('c#').courses[0]?.t, 'C#');

const python = run('python');
assert.equal(python.mode, 'exact');
assert.ok(python.guides.length && python.courses.length, 'python: both groups expected');
assert.equal(python.courses[0].t, 'Python');

for (const q of ['xqzzy', 'zzzz qqqq']) assert.equal(run(q).mode, 'none', `${q}: expected no result`);
assert.equal(run('').mode, 'empty');
assert.equal(run('the').mode, 'exact', 'a query of only stop words must still search');
assert.ok(page(run('is coddy free'), '/is-coddy-free.html'), 'is coddy free: its own page missing');

console.log(`Search checks passed on ${records.length} records`);
