import assert from 'node:assert/strict';
import { renderOriginal } from '../lib/render-original.mjs';
import { markdownRoute, pageToMarkdown } from '../lib/markdown.mjs';

const live = 'https://compiledopinion.com';
const issues = 'https://github.com/Flintism/compiled-opinion/issues';
const page = `<html><head><meta property="og:url" content="${live}/x.html"></head><body>
<p>Links to Coddy are affiliate links.</p>
<a href="https://coddy.tech/onboard?sub=a">a</a>
<a href="https://coddy.tech/onboard?lang=python&amp;sub=b">b</a>
<a href="https://coddy.tech/onboard">c</a>
<a href="/about.html">d</a><a href="//cdn.example/x.js">e</a><a href="#top">f</a><a href="${issues}">g</a>
<img src="/assets/a.png"><script src="/assets/search.js" defer></script></body></html>`;
const render = (options) => renderOriginal(page, options);

let html = render({});
assert.match(html, /Links to Coddy carry no affiliate code, so I earn nothing from them\./);
assert.doesNotMatch(html, /[?&;]ref=/);
assert.match(html, /<meta name="robots" content="noindex,nofollow"><\/head>/);

html = render({ ref: 'abc' });
assert.match(html, /affiliate links\. I may earn a commission if you subscribe\./);
assert.ok(html.includes('onboard?sub=a&amp;ref=abc"'));
assert.ok(html.includes('onboard?lang=python&amp;sub=b&amp;ref=abc"'));
assert.ok(html.includes('onboard?ref=abc"'));
assert.equal(render({ ref: 'a b&c' }).includes('ref=a%20b%26c"'), true);

const canonical = `${live}/x.html`;
html = render({ canonical });
assert.ok(html.includes(`<link rel="canonical" href="${canonical}"></head>`));
assert.ok(html.includes('href="/about.html"') && html.includes(`href="${issues}"`), 'links are left alone');
assert.ok(render({ canonical, indexable: false }).includes('<meta name="robots" content="noindex,follow">'));

// Markdown and llms.txt links appear on indexable pages only.
const links = { canonical, markdown: `${live}/x.md`, llms: `${live}/llms.txt` };
assert.ok(render(links).includes(`<link rel="alternate" type="text/markdown" href="${live}/x.md"><link rel="describedby" type="text/markdown" href="${live}/llms.txt">`));
assert.ok(!render({ ...links, indexable: false }).includes('text/markdown'));
assert.ok(!render({ markdown: links.markdown, llms: links.llms }).includes('text/markdown'));

// Markdown: H1 first, a Source line, absolute links, no HTML, no run-together tiles.
assert.equal(markdownRoute('/'), '/index.md');
assert.equal(markdownRoute('/coddy-review.html'), '/coddy-review.md');
const md = pageToMarkdown(`<main><p>Links to Coddy carry no affiliate code.</p><h1>Title<a class="anchor" href="#t">#</a></h1>
<div class="chips"><span>Updated <time>20 Dec 2026</time></span><span>4 min read</span></div>
<div class="keynum"><span>$9.99</span><span>a month</span></div>
<a class="guidecard" href="/a.html"><span class="g-title">A</span><span class="g-meta">About a</span></a>
<a class="guidecard" href="/b.html"><span class="g-title">B</span><span class="g-meta">About b</span></a>
<details class="tocbox"><summary>On this page</summary><a href="#t">T</a></details><button>Copy</button>
<h2 id="t">Head<a class="anchor" href="#t">#</a></h2><p><a href="#t">here</a> <a href="https://coddy.tech/x">out</a></p>
<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></main>`, `${live}/p.html`);
assert.ok(md.startsWith(`# Title\n\nSource: ${live}/p.html\n\n`), md);
for (const expected of ['20 Dec 2026 4 min read', '$9.99 a month', `- [A](${live}/a.html): About a\n- [B](${live}/b.html): About b`, `[here](${live}/p.html#t)`, '[out](https://coddy.tech/x)', '| --- | --- |']) {
  assert.ok(md.includes(expected), expected);
}
assert.doesNotMatch(md, /On this page|Copy|<|\[#\]/);
console.log('render checks passed');
