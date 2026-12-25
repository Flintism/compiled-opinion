import * as playwright from 'playwright';
import axe from 'axe-core';
import { loadPages } from './content.mjs';
import { serveExport } from './serve-export.mjs';

// Every width and theme for these; every other page once, at a phone width.
const routes = ['/', '/coddy-review/', '/disclosure/', '/missing-page'];
const everyPage = loadPages().map(({ route }) => route).filter((route) => !routes.includes(route));
const runs = [...[320, 768, 1440].flatMap((width) => ['light', 'dark'].map((theme) => ({ width, theme, list: routes }))), { width: 390, theme: 'light', list: everyPage }];

const engine = process.env.BROWSER ?? 'chrome'; // or firefox, webkit (Safari's engine)
const { server, origin } = await serveExport();
const browser = await (engine === 'chrome' ? playwright.chromium.launch({ channel: 'chrome' }) : playwright[engine].launch());
const failures = [];
await Promise.all(runs.map(async ({ width, theme, list }) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, hasTouch: width <= 1024, ...(engine !== 'firefox' && { isMobile: width <= 1024 }) });
  for (const route of list) {
    const page = await context.newPage();
    const fail = (message) => failures.push(`${route} ${width}px ${theme}: ${message}`);
    // Hydration mismatches (React #418) surface as page errors or console errors.
    page.on('pageerror', (error) => fail(error.message));
    page.on('console', (msg) => { if (msg.type() === 'error' && !/Failed to load resource/.test(msg.text())) fail(`console: ${msg.text()}`); });
    page.on('response', (res) => { if (res.status() >= 400 && res.request().resourceType() !== 'document') fail(`${res.status()} ${new URL(res.url()).pathname}`); });
    try {
      const status = (await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 15000 })).status();
      if (status !== (route === '/missing-page' ? 404 : 200)) fail(`unexpected status ${status}`);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme || document.documentElement.classList.contains(theme), theme, { timeout: 3000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) fail(`overflows by ${overflow}px`);
      await page.waitForLoadState('load');
      await page.addScriptTag({ content: axe.source });
      const { violations } = await page.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
      for (const { id, nodes } of violations) fail(`${id}: ${nodes.map(({ target }) => target).join(', ')}`);
    } catch (error) {
      fail(error.message);
    }
    await page.close();
  }
  await context.close();
}));
await browser.close();
server.close();
console.log(`${runs.reduce((n, { list }) => n + list.length, 0)} scans; ${failures.length} failures`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
