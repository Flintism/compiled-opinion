import { readdir, writeFile, readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import axe from 'axe-core';
import { serveExport } from './serve-export.mjs';

const base = process.env.SITE_BASE_PATH || '';
const output = process.env.A11Y_REPORT || 'a11y-report.json';
const directory = process.env.A11Y_EXPORT || 'out';
const original = JSON.parse(await readFile('content/original/index.json', 'utf8')).map(({ u }) => u).filter((url) => url !== '/404.html');
const docs = (await readdir(path.join(directory, 'docs'), { recursive: true })).filter((file) => file.endsWith('index.html')).map((file) => `/docs/${file.slice(0, -'index.html'.length)}`);
const all = [...new Set(['/', ...original, ...docs, '/__audit_missing__'])].sort();
const routes = process.env.A11Y_ROUTES ? process.env.A11Y_ROUTES.split(',') : all;
const widths = (process.env.A11Y_WIDTHS || '320,390,768,1024,1280,1440').split(',').map(Number);
const jobs = widths.flatMap((width) => ['light', 'dark'].flatMap((theme) => routes.map((route) => ({ width, theme, route }))));
const workers = Number(process.env.A11Y_WORKERS || 4);
if (!routes.length || !widths.every((width) => Number.isInteger(width) && width > 0) || !Number.isInteger(workers) || workers < 1) throw new Error('Invalid audit matrix');
const { server, origin } = await serveExport({ base, directory });
const results = [];
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined });
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, async () => {
    let context, config;
    try {
      while (cursor < jobs.length) {
        const { width, theme, route } = jobs[cursor++];
        const key = `${width}-${theme}`;
        if (key !== config) {
          await context?.close();
          context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, hasTouch: width <= 1024, isMobile: width <= 1024 });
          config = key;
        }
        const page = await context.newPage();
        const row = { width, theme, route, errors: [], violations: [], incomplete: [] };
        page.on('pageerror', (error) => row.errors.push(error.message));
        page.on('response', (res) => {
          if (res.url().startsWith(`${origin}/`) && res.status() >= 400 && res.request().resourceType() !== 'document') row.errors.push(`${res.status()} ${new URL(res.url()).pathname}`);
        });
        let timer;
        const scan = async () => {
          const response = await page.goto(`${origin}${base}${route}`, { waitUntil: 'domcontentloaded', timeout: 12000 });
          const expected = route === '/__audit_missing__' ? 404 : 200;
          if (response.status() !== expected) row.errors.push(`Expected ${expected}, got ${response.status()}`);
          await page.evaluate(() => document.fonts.ready.then(() => {}));
          await page.waitForFunction((theme) => document.documentElement.dataset.theme === theme || document.documentElement.classList.contains(theme), theme, { timeout: 3000 });
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (overflow > 1) row.errors.push(`Document overflows by ${overflow}px`);
          await page.addScriptTag({ content: axe.source });
          const result = await page.evaluate(() => window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } }));
          const summarize = ({ id, impact, nodes }) => ({ id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })) });
          row.violations = result.violations.map(summarize);
          row.incomplete = result.incomplete.map(summarize);
        };
        try {
          await Promise.race([scan(), new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Scan exceeded 25 seconds')), 25000);
          })]);
        } catch (error) {
          row.errors.push(error.message);
        } finally {
          clearTimeout(timer);
          await page.close();
          results.push(row);
          if (results.length % 100 === 0) console.log(`${results.length}/${jobs.length} scans complete`);
        }
      }
    } finally {
      await context?.close();
    }
  }));
} finally {
  await browser?.close();
  server.close();
}
const failed = results.filter(({ errors, violations }) => errors.length || violations.length);
await writeFile(output, JSON.stringify({ base, routes, widths, failed: failed.length, results }, null, 2));
console.log(`${results.length}/${jobs.length} scans; ${failed.length} failed; ${results.filter((row) => row.incomplete.length).length} need manual rule review. Report: ${path.resolve(output)}`);
if (failed.length || results.length !== jobs.length) process.exitCode = 1;
