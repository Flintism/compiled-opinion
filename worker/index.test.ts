import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAffiliateUrl } from '../lib/affiliates.ts';
import { listedCourse } from '../lib/udemy.ts';
import { handleGo } from './index.ts';

const coddyHome = buildAffiliateUrl('coddy', '/');
const go = (path: string, clicks: unknown[] = [], init: RequestInit = {}) =>
  handleGo(new Request(`https://compiledopinion.com${path}`, { ...init, headers: { referer: 'https://compiledopinion.com/coddy-review/', ...init.headers } }),
    { CLICKS: { writeDataPoint: (point) => void clicks.push(point) } });

test('builder: coddy destinations never contain the word javascript, which OneLink redirects to the App Store', () => {
  const url = buildAffiliateUrl('coddy', '/landing/courses/array_methods_in_javascript', 'hub');
  assert.doesNotMatch(new URL(url).searchParams.get("af_web_dp")!, /javascript/i);
  assert.match(url, /af_web_dp=https%3A%2F%2Fcoddy\.tech%2Flanding%2Fcourses%2Farray_methods_in_java%2573cript&/);
});

test('builder: coddy OneLink with the encoded deep link, tagged with site and placement', () => {
  assert.equal(buildAffiliateUrl('coddy', '/landing/python', 'hero'),
    'https://link.coddy.tech/bvMS?af_web_dp=https%3A%2F%2Fcoddy.tech%2Flanding%2Fpython&af_sub1=trycoddy77&af_sub2=compiledopinion&af_sub3=hero');
});

test('builder: scrimba gets via, replacing an existing one', () => {
  assert.equal(buildAffiliateUrl('scrimba', '/learn/javascript?via=other&x=1&utm_source=x', 'hero'),
    'https://scrimba.com/learn/javascript?via=u463cffc&x=1&utm_source=compiledopinion&utm_medium=affiliate&utm_campaign=hero');
});

test('builder: udemy only accepts listed tracking links', () => {
  assert.throws(() => buildAffiliateUrl('udemy', '/abc123'));
  const listed = new URL(listedCourse('100-days-of-code-angela')!.url);
  const url = new URL(buildAffiliateUrl('udemy', listed.pathname + listed.search, 'hero'));
  assert.equal(url.searchParams.get('u'), 'https://www.udemy.com/course/100-days-of-code/');
  assert.equal(url.searchParams.get('subId1'), 'compiledopinion');
  assert.equal(url.searchParams.get('subId2'), 'hero');
});

test('builder rejects hostile paths', () => {
  for (const bad of ['https://evil.com', '//evil.com', '/\\evil.com', '\\\\evil.com', 'evil.com', '', '/a\nb', '/a\\b', 'javascript:alert(1)']) {
    assert.throws(() => buildAffiliateUrl('coddy', bad), Error, bad);
    assert.throws(() => buildAffiliateUrl('scrimba', bad), Error, bad);
  }
});

test('worker: valid link redirects and counts one click', () => {
  const clicks: unknown[] = [];
  const response = go('/go/coddy/test/?u=/landing/python', clicks);
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), buildAffiliateUrl('coddy', '/landing/python', 'test'));
  assert.match(response.headers.get('location') ?? '', /af_sub2=compiledopinion&af_sub3=test$/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.deepEqual(clicks, [{ blobs: ['coddy', 'test', '/coddy-review/', '', '/landing/python'], doubles: [1], indexes: ['coddy:test'] }]);
});

test('worker: HEAD requests and link-preview bots are redirected but not counted', () => {
  const clicks: unknown[] = [];
  const target = buildAffiliateUrl('coddy', '/landing/python', 'test');
  assert.equal(go('/go/coddy/test/?u=/landing/python', clicks, { method: 'HEAD' }).headers.get('location'), target);
  assert.equal(go('/go/coddy/test/?u=/landing/python', clicks, { headers: { 'user-agent': 'Slackbot-LinkExpanding 1.0' } }).headers.get('location'), target);
  assert.deepEqual(clicks, []);
});

test('worker: a failing click counter keeps the deep link and placement', () => {
  const response = handleGo(new Request('https://compiledopinion.com/go/coddy/test/?u=/landing/python'),
    { CLICKS: { writeDataPoint: () => { throw new Error('down'); } } });
  assert.equal(response.headers.get('location'), buildAffiliateUrl('coddy', '/landing/python', 'test'));
});

test('worker: hostile u, bad product and bad placement land on the merchant home page, uncounted', () => {
  const clicks: unknown[] = [];
  for (const path of ['/go/coddy/x/?u=//evil.com', '/go/coddy/x/?u=https://evil.com', '/go/coddy/x/?u=/%5Cevil.com', '/go/coddy/x/?u=%2F%5Cevil.com',
    '/go/coddy/x/', '/go/coddy/BAD_PLACEMENT/?u=/']) {
    const response = go(path, clicks);
    assert.equal(response.status, 302, path);
    assert.equal(response.headers.get('location'), coddyHome, path);
  }
  assert.equal(go('/go/scrimba/x/?u=//evil.com', clicks).headers.get('location'), buildAffiliateUrl('scrimba', '/'));
  assert.equal(go('/go/udemy/x/?u=/abc', clicks).headers.get('location'), 'https://www.udemy.com/');
  assert.equal(go('/go/nope/x/?u=/', clicks).headers.get('location'), '/');
  assert.deepEqual(clicks, []);
});

test('UdemyPick has nothing to render for an unlisted course', () => {
  assert.equal(listedCourse('nope'), undefined);
});

test('search: the page named for the query outranks a short page that mentions it', async () => {
  const { rankHits } = await import('../lib/search-rank.ts');
  const hit = (url: string, type: string, content: string, short = '') => ({ url, type, content, breadcrumbs: [short] });
  const items = [
    hit('/advertise/', 'page', 'Advertise on Compiled Opinion', 'Advertise'), hit('/advertise/', 'text', 'Free Python apps'),
    hit('/best-free-python-apps/', 'page', 'The best app to learn Python free', 'Python apps'),
    hit('/best-free-python-apps/#a', 'heading', 'A'), hit('/best-free-python-apps/#b', 'heading', 'B'), hit('/best-free-python-apps/#c', 'heading', 'C'),
  ];
  assert.deepEqual(rankHits(items, 'python apps').map((h) => h.url),
    ['/best-free-python-apps/', '/best-free-python-apps/#a', '/best-free-python-apps/#b', '/advertise/']);
  assert.equal(rankHits(items, 'Advertise')[0].url, '/advertise/');
});

test('search: a page named for one query word beats pages that only mention the others', async () => {
  const { rankHits } = await import('../lib/search-rank.ts');
  const page = (url: string, content: string, short: string) => ({ url, type: 'page', content, breadcrumbs: [short] });
  const items = [
    page('/are-coding-certificates-worth-it/', 'Are coding certificates worth it?', 'Are certificates worth it?'),
    page('/coddy-price-history/', 'Coddy price history: what it cost since 2023', 'Price history'),
    page('/coddy-facts/', 'Coddy facts: plans, prices, limits and rules', 'Coddy facts'),
    page('/coddy-vs-scrimba/', 'Coddy vs Scrimba: which one to build websites with', 'Coddy vs Scrimba'),
  ];
  assert.equal(rankHits(items, 'scrimba price')[0].url, '/coddy-vs-scrimba/');
  assert.equal(rankHits(items, 'coddy price history')[0].url, '/coddy-price-history/');
});
