import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildAffiliateUrl } from '../lib/affiliates.ts';
import { listedCourse } from '../lib/udemy.ts';
import { handleGo } from './index.ts';

const coddyHome = buildAffiliateUrl('coddy', '/');
const go = (path: string, clicks: unknown[] = []) =>
  handleGo(new Request(`https://compiledopinion.com${path}`, { headers: { referer: 'https://compiledopinion.com/coddy-review/' } }),
    { CLICKS: { writeDataPoint: (point) => void clicks.push(point) } });

test('builder: coddy OneLink with the encoded deep link', () => {
  assert.equal(buildAffiliateUrl('coddy', '/landing/python'),
    'https://link.coddy.tech/bvMS?af_web_dp=https%3A%2F%2Fcoddy.tech%2Flanding%2Fpython&af_sub1=trycoddy77');
});

test('builder: scrimba gets via, replacing an existing one', () => {
  assert.equal(buildAffiliateUrl('scrimba', '/learn/javascript?via=other&x=1'), 'https://scrimba.com/learn/javascript?via=u463cffc&x=1');
});

test('builder: udemy has no listed links yet, so everything fails', () => {
  assert.throws(() => buildAffiliateUrl('udemy', '/abc123'));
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
  assert.equal(response.headers.get('location'), buildAffiliateUrl('coddy', '/landing/python'));
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.deepEqual(clicks, [{ blobs: ['coddy', 'test', '/coddy-review/', ''], doubles: [1], indexes: ['coddy:test'] }]);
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
