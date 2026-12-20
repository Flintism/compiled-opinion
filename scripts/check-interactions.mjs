import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { serveExport } from './serve-export.mjs';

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
    await check('Skip links and docs home navigation', async () => {
      for (const route of ['/', '/docs/', '/finish-date.html']) {
        await visit(route);
        await page.keyboard.press('Tab');
        const target = await page.locator(':focus').getAttribute('href');
        assert.match(target, /^#/);
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        assert.ok(await page.locator(':focus').evaluate((el, target) => document.querySelector(target).contains(el), target));
      }
      await visit('/docs/');
      await page.getByRole('link', { name: 'Compiled Opinion', exact: true }).filter({ visible: true }).first().click();
      await page.waitForURL(`${origin}/`);
    });
    await check('Original search: groups, show all, close matches, no result, focus return', async () => {
      const loaded = [];
      page.on('request', (request) => { if (/\/assets\/(minisearch\.js|search-index\.json)/.test(request.url())) loaded.push(request.url()); });
      await visit('/');
      assert.deepEqual(loaded, [], 'search code must not load before the dialog opens');
      const button = page.locator('.searchbtn');
      const query = page.getByRole('combobox');
      const options = page.getByRole('option');
      await button.press('Enter');
      await page.locator('dialog[open]').waitFor();
      await page.getByText('Start here', { exact: true }).waitFor();
      assert.equal(await options.count(), 4);
      await scan();
      await query.fill('python');
      await page.getByRole('group', { name: /^Guides/ }).waitFor();
      const courses = page.getByRole('group', { name: /^Courses/ });
      assert.match(await courses.innerText(), /^courses\s+\d+/i);
      assert.equal(await courses.getByRole('option').count(), 4, '3 courses plus the Show all control');
      assert.ok(await page.getByRole('group', { name: /^Guides/ }).getByRole('option').first().evaluate((el) => el.getBoundingClientRect().bottom <= el.closest('.sd-list').getBoundingClientRect().bottom), 'the first guide shows without scrolling the results');
      assert.ok(await page.locator('.sd-list mark').count(), 'matches are highlighted');
      assert.ok(await page.locator('.sd-g a[href*="#"]').count(), 'a guide result links to its section');
      await query.press('ArrowDown');
      assert.ok(await query.getAttribute('aria-activedescendant'));
      await scan();
      await page.getByRole('option', { name: /^Show all \d+ courses/ }).click();
      assert.ok(await courses.getByRole('option').count() > 4);
      assert.ok(await query.evaluate((el) => el === document.activeElement), 'focus stays in the search box');
      assert.ok(await courses.getByRole('option').nth(3).getAttribute('aria-selected') === 'true', 'selection moves to the first revealed course');
      await scan();
      await query.fill('java');
      assert.equal(await page.locator('.sd-h').first().innerText().then((t) => t.split(/\s/)[0].toLowerCase()), 'courses');
      await query.fill('pyhton');
      await page.getByText('No exact match for "pyhton". Showing close matches.').waitFor();
      await page.getByRole('option', { name: /^Python/ }).first().waitFor();
      await query.fill('xqzzy');
      await page.getByText(/^Nothing matches/).waitFor();
      assert.equal(await options.count(), 4);
      await page.getByRole('option', { name: 'Is Coddy free?' }).waitFor();
      for (const name of ['Coddy Plus vs Pro', 'Course directory', 'All guides']) await page.getByRole('option', { name }).waitFor();
      await scan();
      await query.fill('refund');
      await options.first().waitFor();
      await query.press('Enter');
      await page.waitForURL((url) => url.pathname.endsWith('.html'));
      await visit('/');
      await button.press('Enter');
      await query.fill('python');
      await query.press('Escape');
      await page.locator('.searchbtn:focus').waitFor();
    });
    await check('Original search: load failure and retry', async () => {
      await page.route(/search-index\.json/, (route) => route.abort());
      await visit('/');
      await page.locator('.searchbtn').press('Enter');
      await page.getByText(/Search could not load/).waitFor();
      await page.unroute(/search-index\.json/);
      await page.getByRole('button', { name: 'Try again' }).click();
      await page.getByRole('option').first().waitFor();
    });
    await check('Fumadocs sidebar and search dialog', async () => {
      await visit('/docs/');
      const menu = page.getByRole('button', { name: 'Open Sidebar', exact: true });
      if (await menu.isVisible()) {
        await menu.press('Enter');
        const close = page.locator('#nd-sidebar-mobile').getByRole('button', { name: 'Close Sidebar', exact: true });
        await close.waitFor();
        await scan();
        await close.press('Enter');
        await close.waitFor({ state: 'hidden' });
      }
      const trigger = page.getByRole('button', { name: /^(Open )?Search/ }).filter({ visible: true }).first();
      await trigger.press('Enter');
      const dialog = page.getByRole('dialog', { name: 'Search' });
      await dialog.waitFor();
      const query = dialog.getByRole('combobox');
      await query.fill('python');
      await dialog.getByRole('option').first().waitFor({ timeout: 5000 });
      await scan();
      await query.press('Escape');
      await dialog.waitFor({ state: 'hidden' });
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
    if (width === 320) await check('Claims table scrolls from the keyboard', async () => {
      await visit('/coddy-claims.html');
      const region = page.getByRole('region', { name: 'Verdict labels used on this page.' });
      for (let i = 0; i < 60; i++) {
        await page.keyboard.press('Tab');
        if (await region.evaluate((el) => el === document.activeElement)) break;
      }
      assert.ok(await region.evaluate((el) => el === document.activeElement));
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.getElementById('claims-key-caption')?.closest('.tablewrap')?.scrollLeft > 0);
    });
    await check('Calculator keyboard result and restored settings', async () => {
      await visit('/finish-date.html?days=4&pace=8');
      await page.locator('[data-result] .calc-course').waitFor();
      const slider = page.locator('#calc-days');
      assert.equal(await slider.inputValue(), '4');
      await slider.press('ArrowRight');
      assert.equal(await slider.inputValue(), '5');
      assert.equal(new URL(page.url()).searchParams.get('days'), '5');
      await page.reload();
      await page.locator('[data-result] .calc-course').waitFor();
      assert.equal(await slider.inputValue(), '5');
      await scan();
    });
    await check('Calculator data failure', async () => {
      await page.route('**/assets/courses.json', (route) => route.abort());
      try {
        await visit('/finish-date.html');
        await page.getByText(/The course list did not load/).waitFor({ timeout: 4000 });
        await scan();
      } finally {
        await page.unroute('**/assets/courses.json');
      }
    });
    await check('Short-course calculator tie uses the session count', async () => {
      await visit('/finish-date.html?course=currency_converter__python_project&days=1&pace=8');
      const result = page.locator('[data-result]');
      await result.getByText('Free and Plus both take 1 session in this estimate.').waitFor();
      assert.match(await result.innerText(), /Assumed study days: Sat\./);
      assert.match(await result.getByRole('link', { name: /on Coddy/ }).getAttribute('href'), /^https:\/\/coddy\.tech\/landing\/courses\/currency_converter__python_project$/);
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
