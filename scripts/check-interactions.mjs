import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { serveExport } from './serve-export.mjs';

const routes = ['/', '/coddy-review/', '/disclosure/'];
const { server, origin } = await serveExport();
let browser;
const failures = [];
let tested = 0;

try {
  browser = await chromium.launch({ channel: 'chrome' });
  for (const width of [320, 768, 1440]) for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce', hasTouch: width < 1100, isMobile: width < 1100 });
    const page = await context.newPage();
    page.setDefaultTimeout(7000);
    const check = async (name, run) => {
      tested++;
      try { await run(); } catch (error) { failures.push(`${name} ${width}px ${theme}: ${error.message}`); }
    };
    const visit = (path) => page.goto(origin + path);
    const scan = async () => {
      await page.addScriptTag({ content: axe.source });
      const issues = await page.evaluate(async () => (await window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(', ')}`));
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
    await check('Disclosure fills in after load, outside the server HTML, without moving the page', async () => {
      for (const route of ['/', '/coddy-review/']) {
        const raw = await (await fetch(origin + route)).text();
        assert.ok(/<aside class="disclosure" data-nosnippet="true"[^>]*><\/aside>/.test(raw), `${route}: aside must be empty in the HTML`);
        assert.ok(!/We earn a commission/.test(raw.replace(/<script[\s\S]*?<\/script>/g, '')), `${route}: disclosure text in the HTML`);
        await visit(route);
        await page.locator('aside.disclosure').getByText(/We earn a commission if you buy through the Coddy links/).waitFor();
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
      await query.press('Escape'); // the first Escape clears a search field
      await query.press('Escape');
      await dialog.waitFor({ state: 'detached' });
      await page.locator('.searchbtn:focus').waitFor();
      await page.keyboard.press('Control+k');
      await page.locator('dialog[open]').waitFor();
      await page.getByRole('combobox').fill('refund');
      await page.getByRole('option').first().waitFor();
      await page.getByRole('combobox').press('Enter');
      await page.waitForURL((url) => url.pathname !== '/');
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
      const bar = page.locator('[class="mobilecta"]');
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
      await page.locator('.tocbox a', { hasText: 'My verdict' }).click();
      assert.ok(await page.locator('#my-verdict').evaluate((el) => el.getBoundingClientRect().top < 400));
    });
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
}
console.log(`${tested - failures.length}/${tested} interaction checks passed`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
