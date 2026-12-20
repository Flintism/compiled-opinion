import { chromium } from 'playwright';
import axe from 'axe-core';
import { serveExport } from './serve-export.mjs';

const routes = ['/', '/coddy-review/', '/disclosure/', '/missing-page'];

const { server, origin } = await serveExport();
const browser = await chromium.launch({ channel: 'chrome' });
const failures = [];
await Promise.all([320, 768, 1440].flatMap((width) => ['light', 'dark'].map(async (theme) => {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, hasTouch: width <= 1024, isMobile: width <= 1024 });
  for (const route of routes) {
    const page = await context.newPage();
    const fail = (message) => failures.push(`${route} ${width}px ${theme}: ${message}`);
    page.on('pageerror', (error) => fail(error.message));
    page.on('response', (res) => { if (res.status() >= 400 && res.request().resourceType() !== 'document') fail(`${res.status()} ${new URL(res.url()).pathname}`); });
    try {
      const status = (await page.goto(origin + route, { waitUntil: 'domcontentloaded', timeout: 15000 })).status();
      if (status !== (route === '/missing-page' ? 404 : 200)) fail(`unexpected status ${status}`);
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme || document.documentElement.classList.contains(theme), theme, { timeout: 3000 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 1) fail(`overflows by ${overflow}px`);
      await page.addScriptTag({ content: axe.source });
      const { violations } = await page.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
      for (const { id, nodes } of violations) fail(`${id}: ${nodes.map(({ target }) => target).join(', ')}`);
    } catch (error) {
      fail(error.message);
    }
    await page.close();
  }
  await context.close();
})));
await browser.close();
server.close();
console.log(`${routes.length * 6} scans; ${failures.length} failures`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
}
