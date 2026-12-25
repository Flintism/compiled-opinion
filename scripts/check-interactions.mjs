import assert from 'node:assert/strict';
import * as playwright from 'playwright';
import axe from 'axe-core';
import { serveExport } from './serve-export.mjs';

const engine = process.env.BROWSER ?? 'chrome'; // or firefox, webkit (Safari's engine)
const routes = ['/', '/coddy-review/', '/disclosure/'];
const { server, origin } = await serveExport();
let browser;
const failures = [];
let tested = 0;

try {
  browser = await (engine === 'chrome' ? playwright.chromium.launch({ channel: 'chrome' }) : playwright[engine].launch());
  await Promise.all([320, 768, 1440].map(async (width) => { for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce', hasTouch: width < 1100, ...(engine !== 'firefox' && { isMobile: width < 1100 }) });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const check = async (name, run) => {
      tested++;
      try { await run(); } catch (error) { failures.push(`${name} ${width}px ${theme}: ${error.message}`); }
    };
    const visit = (path) => page.goto(origin + path);
    const scan = async (exclude = []) => {
      await page.addScriptTag({ content: axe.source });
      const issues = await page.evaluate(async (exclude) => (await window.axe.run(exclude.length ? { exclude } : document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(', ')}`), exclude);
      assert.deepEqual(issues, []);
    };

    await check('Skip link', async () => {
      for (const route of routes) {
        await visit(route);
        await page.keyboard.press('Tab');
        assert.equal(await page.locator(':focus').getAttribute('href'), '#content');
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.ok(await page.locator(':focus').evaluate((el) => document.querySelector('#content').contains(el)));
      }
    });
    if (width === 320) await check('Header: the menu stays on one row at every width', async () => {
      await visit('/blog/');
      const wrapped = [];
      for (const w of [...Array(56).keys()].map((i) => 320 + i * 20)) {
        await page.setViewportSize({ width: w, height: 900 });
        if (await page.locator('header.site nav a').evaluateAll((els) => new Set(els.map((el) => el.getBoundingClientRect().top)).size) > 1) wrapped.push(w);
      }
      await page.setViewportSize({ width, height: 900 });
      assert.deepEqual(wrapped, []);
    });
    await check('Header: nothing overlaps or leaves the screen', async () => {
      await visit('/coddy-vs-scrimba/');
      const boxes = await page.locator('header.site > *, header.site nav a').evaluateAll((els) => els.map((el) => { const r = el.getBoundingClientRect(); return { name: el.textContent.trim() || el.className, l: r.left, r: r.right, t: r.top, b: r.bottom, nav: !!el.closest('nav') && el.tagName === 'A' }; }));
      const vw = await page.evaluate(() => document.documentElement.clientWidth);
      for (const a of boxes) assert.ok(a.l >= 0 && a.r <= vw + 0.5, `${a.name} leaves the screen`);
      const spill = await page.locator('header.site nav a').evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent));
      assert.deepEqual(spill, [], 'label text spills out of its link');
      const peers = (a, b) => a.nav === b.nav;  // compare links with links, header children with header children
      for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) if (peers(a, b) && a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1) assert.fail(`${a.name} overlaps ${b.name}`);
    });
    await check('Disclosure fills in after load, outside the server HTML, without moving the page', async () => {
      for (const route of ['/', '/coddy-review/']) {
        const raw = await (await fetch(origin + route)).text();
        assert.ok(/<aside class="disclosure" data-nosnippet="true"[^>]*><\/aside>/.test(raw), `${route}: aside must be empty in the HTML`);
        assert.ok(!/We earn a commission/.test(raw.replace(/<script[\s\S]*?<\/script>/g, '')), `${route}: disclosure text in the HTML`);
        await visit(route);
        await page.locator('aside.disclosure').getByText(/We earn a commission if you buy through the [A-Za-z ,]+ links/).waitFor();
        // Same layout as with JS off, where the aside stays empty: nothing moves when the sentence appears. (Measuring
        // CLS directly also picks up sub-pixel web-font swaps, which are not the disclosure.)
        const top = () => page.evaluate(() => ({ h1: document.querySelector('h1').getBoundingClientRect().top, aside: document.querySelector('aside.disclosure').offsetHeight }));
        const noJs = await browser.newContext({ viewport: { width, height: 900 }, javaScriptEnabled: false });
        const bare = await noJs.newPage();
        await bare.goto(origin + route);
        const before = await bare.evaluate(() => ({ h1: document.querySelector('h1').getBoundingClientRect().top, aside: document.querySelector('aside.disclosure').offsetHeight }));
        await noJs.close();
        const after = await top();
        assert.ok(Math.abs(before.h1 - after.h1) < 1.5 && before.aside === after.aside, `${route}: layout moved ${JSON.stringify({ before, after })}`);
      }
      await visit('/disclosure/');
      assert.equal(await page.locator('aside.disclosure').count(), 0);
    });
    await check('Merchant links go through /go/', async () => {
      await visit('/coddy-review/');
      const links = page.locator('a[data-product]');
      assert.ok(await links.count() >= 2);
      for (const a of await links.all()) {
        assert.match(await a.getAttribute('href'), /^\/go\/coddy\/[a-z0-9-]+\/\?u=\/onboard$/);
        assert.equal(await a.getAttribute('rel'), 'sponsored nofollow noopener');
      }
    });
    if (width === 1440 && theme === 'light') await check('Search: the main query of each page puts that page first', async () => {
      const cases = { 'is coddy free': '/is-coddy-free/', 'coddy plus vs pro': '/coddy-plus-vs-pro/', 'coddy price history': '/coddy-price-history/', 'coddy alternatives': '/coddy-alternatives/', 'coddy vs mimo': '/coddy-vs-mimo/', 'coddy vs scrimba': '/coddy-vs-scrimba/', 'coddy courses': '/coddy-courses/', 'python apps': '/best-free-python-apps/', 'learn python': '/learn-python/', 'learn web development': '/learn-web-development-free/', 'coding certificates': '/are-coding-certificates-worth-it/', 'finish date calculator': '/coddy-finish-date-calculator/', 'coddy facts': '/coddy-facts/', 'learn to code': '/how-to-learn-coding-online/', 'scrimba price': '/scrimba-review/', 'scrimba review': '/scrimba-review/', 'udemy review': '/udemy-review/', 'scrimba vs udemy': '/scrimba-vs-udemy/' };
      await visit('/');
      await page.locator('.searchbtn').click();
      const query = page.getByRole('combobox');
      const wrong = [];
      for (const [q, want] of Object.entries(cases)) {
        await query.fill(q);
        await page.waitForFunction((q) => document.querySelector('#sd-o0') && document.querySelector('.sd-status')?.textContent && document.querySelector('#sd-q').value === q, q);
        // the list still shows the last query for a moment, so give the right answer time to arrive
        await page.waitForFunction((want) => document.querySelector('#sd-o0')?.getAttribute('href') === want, want, { timeout: 2000 }).catch(() => {});
        const got = new URL(await page.locator('#sd-o0').getAttribute('href'), origin).pathname;
        if (got !== want) wrong.push(`"${q}" -> ${got}, want ${want}`);
      }
      assert.deepEqual(wrong, []);
      await query.press('Escape');
    });
    await check('Search: opens from button and Ctrl+K, finds a page, closes with focus return', async () => {
      const loaded = [];
      page.on('request', (r) => { if (r.url().endsWith('/search.json')) loaded.push(r.url()); });
      await visit('/');
      assert.deepEqual(loaded, [], 'index must not load before the dialog opens');
      const button = page.locator('.searchbtn');
      await button.press('Enter');
      const dialog = page.locator('dialog[open]');
      await dialog.waitFor();
      const query = page.getByRole('combobox');
      await query.fill('refund');
      await page.getByRole('option').first().waitFor();
      await scan();
      await query.press('ArrowDown');
      assert.ok(await query.getAttribute('aria-activedescendant'));
      await query.fill('xqzzy');
      await page.getByText(/^Nothing matches/).waitFor();
      await query.press('Escape'); // one press closes, as the dialog's hint says
      await dialog.waitFor({ state: 'detached' });
      await page.locator('.searchbtn:focus').waitFor();
      await page.keyboard.press('Control+k');
      await page.locator('dialog[open]').waitFor();
      await page.getByRole('combobox').fill('refund');
      await page.getByRole('option').first().waitFor();
      await page.getByRole('combobox').press('Enter');
      await page.waitForURL((url) => url.pathname !== '/');
    });
    await check('Goal picker: one answer at a time, by keyboard, without moving the page', async () => {
      await visit('/');
      const shown = () => page.locator('.pick').evaluateAll((els) => els.filter((el) => getComputedStyle(el).visibility === 'visible').map((el) => el.dataset.goal));
      const height = () => page.locator('.picker').evaluate((el) => el.offsetHeight);
      assert.deepEqual(await shown(), ['habit']);
      assert.deepEqual(await page.locator('.picker-out *').evaluateAll((els) => { const box = els[0].parentElement.getBoundingClientRect(); return els.filter((el) => el.getBoundingClientRect().right > box.right + 1).map((el) => el.textContent.slice(0, 20)); }), [], 'cut off by the panel');
      const before = await height();
      await page.locator('.picker input').first().focus();
      for (const goal of ['web', 'deep', 'nothing']) {
        await page.keyboard.press('ArrowRight');
        for (let i = 0; i < 20 && String(await shown()) !== goal; i++) await page.waitForTimeout(50); // WebKit can take a few frames
        assert.deepEqual(await shown(), [goal]);
        assert.equal(await height(), before);
      }
    });
    await check('Theme: quick clicks all count', async () => {
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await visit('/');
      const box = await page.locator('.themetoggle').boundingBox();
      const click = () => page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { delay: 60 }); // held as long as a person would
      for (const gap of [40, 120, 260]) {
        await click();
        await page.waitForTimeout(gap);
        await click();
        await page.waitForTimeout(600);
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme, `second click after ${gap}ms`);
      }
      await click();
      await page.waitForTimeout(60);
      const link = await page.locator('header.site nav a').nth(1).boundingBox();
      await page.mouse.click(link.x + link.width / 2, link.y + link.height / 2, { delay: 60 });
      await page.waitForURL('**/reviews/');
      await page.evaluate(() => localStorage.removeItem('theme'));
      await page.emulateMedia({ reducedMotion: 'reduce' });
    });
    await check('Theme toggle persists', async () => {
      await visit('/');
      await page.locator('.themetoggle').press('Enter');
      const next = theme === 'light' ? 'dark' : 'light';
      await page.locator(`html[data-theme="${next}"]`).waitFor({ state: 'attached' });
      await page.reload();
      assert.equal(await page.locator('html').getAttribute('data-theme'), next);
      await page.evaluate(() => localStorage.removeItem('theme'));
    });
    await check('Mobile CTA: only on phones, after the verdict, stays closed once dismissed', async () => {
      await visit('/coddy-review/');
      const bar = page.locator('.mobilecta');
      await page.evaluate(() => window.scrollTo(0, 900));
      if (width > 700) {
        assert.ok(!(await bar.isVisible()));
        return;
      }
      await bar.waitFor({ state: 'visible' });
      await bar.getByRole('button').click();
      await bar.waitFor({ state: 'hidden' });
      await page.reload();
      await page.evaluate(() => window.scrollTo(0, 900));
      await page.waitForTimeout(300);
      assert.ok(!(await bar.isVisible()));
      await page.evaluate(() => sessionStorage.clear());
      await visit('/disclosure/');
      assert.equal(await page.locator('.mobilecta').count(), 0);
    });
    await check('Contents link scrolls to its heading', async () => {
      await visit('/coddy-review/');
      if (width < 1400) await page.locator('.tocbox summary').click();
      await page.locator('.tocbox a', { hasText: 'Refunds and cancelling' }).click();
      assert.ok(await page.locator('#refunds-and-cancelling').evaluate((el) => el.getBoundingClientRect().top < 400));
    });
    await check('Finish-date calculator: server form, dates after mount, inputs and share URL', async () => {
      const raw = await (await fetch(origin + '/coddy-finish-date-calculator/')).text();
      assert.equal((raw.match(/<optgroup/g) ?? []).length, 9, 'select is server-rendered with optgroups');
      assert.ok(/If you started on 20 Dec 2026/.test(raw) && /<noscript>/.test(raw), 'static twin is in the HTML');
      assert.ok(!/class="cbars"/.test(raw), 'no computed dates in the server HTML');
      await visit('/coddy-finish-date-calculator/?course=python&days=5&pace=3');
      await page.locator('.cbars').waitFor();
      await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copied = t; } }, configurable: true }); });
      const verdict = page.locator('.calc-verdict');
      assert.match(await verdict.innerText(), /Free and Plus both take 73 sittings/);
      const label = await page.locator('.cbars').getAttribute('aria-label');
      await page.locator('#calc-pace').fill('20');
      await page.getByText(/Plus could finish \d+ days? sooner/).waitFor();
      assert.notEqual(await page.locator('.cbars').getAttribute('aria-label'), label);
      assert.match(page.url(), /[?&]pace=20/);
      await page.locator('#calc-course').selectOption('sql');
      await page.locator('#calc-days').fill('2');
      assert.match(page.url(), /course=sql&days=2&pace=20/);
      assert.match(await page.locator('.calc-course').innerText(), /^SQL: 99 lesson pages/);
      assert.match(await page.locator('.calc-go a').getAttribute('href'), /^\/go\/coddy\/calculator\/\?u=\/landing\/sql$/);
      await page.getByRole('button', { name: 'Copy a link to this result' }).click();
      await page.getByRole('button', { name: 'Link copied' }).waitFor();
      assert.match(await page.evaluate(() => window.__copied), /course=sql&days=2&pace=20/);
      await scan(['header.site']); // the shared header is checked by check-a11y
    });
    await check('Course index: complete without JavaScript, filter only hides rows', async () => {
      const raw = await (await fetch(origin + '/coddy-courses/')).text();
      assert.equal((raw.match(/<li id="[^"]+" data-name/g) ?? []).length, 185);
      assert.ok(!/<li [^>]*hidden/.test(raw));
      await visit('/coddy-courses/');
      const filter = page.getByRole('textbox', { name: 'Find a course' });
      const openGroups = () => page.$$eval('.cidx-group', (g) => g.map((d) => d.open).join());
      const openBefore = await openGroups();
      await filter.fill('lua');
      await page.getByText(/^\d+ courses?$/).waitFor();
      const visible = await page.locator('.cidx li:visible').count();
      assert.ok(visible >= 1 && visible < 10, `lua matched ${visible}`);
      assert.ok(await page.locator('#lua').isVisible());
      await filter.fill('zzzz');
      await page.getByText(/^No courses match/).waitFor();
      await page.getByRole('button', { name: 'Clear' }).click();
      assert.equal(await openGroups(), openBefore, 'Clear puts back the groups that were open before the search');
      assert.equal(await page.locator('.cidx li:visible').count(), 185 - (await page.locator('.cidx-group:not([open]) li').count()));
      assert.match(await page.locator('#python a', { hasText: 'Finish date' }).getAttribute('href'), /course=python$/);
      await scan(['header.site']);
    });
    await context.close();
  } }));
} finally {
  await browser?.close();
  server.close();
}
console.log(`${tested - failures.length}/${tested} interaction checks passed`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
