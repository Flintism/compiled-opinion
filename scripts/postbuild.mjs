import { readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { origin } from '../lib/origin.mjs';
import { affiliateStatus, renderOriginal } from '../lib/render-original.mjs';
import { isIndexableRoute } from '../lib/index-policy.mjs';
import { markdownRoute, pageToMarkdown } from '../lib/markdown.mjs';

const ref = process.env.CODDY_AFFILIATE_REF?.trim();

// The extensionless homepage route exports as out/index.
renameSync('out/index', 'out/index.html');
writeFileSync('out/404.html', renderOriginal(readFileSync('content/original/404.html', 'utf8'), { ref }));

// Cloudflare: serve index.html at its folder URL (see wrangler.jsonc).
const folders = readdirSync('out/docs', { recursive: true }).filter((file) => path.basename(file) === 'index.html')
  .map((file) => path.posix.join('/docs', path.dirname(file)));
writeFileSync('out/_redirects', ['/index.html / 301', '/ /index.html 200',
  ...folders.flatMap((folder) => [`${folder} ${folder}/ 301`, `${folder}/ ${folder}/index.html 200`])].join('\n') + '\n');

// Pages in llms.txt sections, in order. Titles and descriptions come from index.json.
const sections = {
  Coddy: ['/', '/coddy-review.html', '/is-coddy-free.html', '/coddy-plus-vs-pro.html', '/is-coddy-good-for-python.html', '/coddy-courses.html'],
  Comparisons: ['/coddy-vs-mimo.html', '/coddy-vs-codecademy.html', '/coddy-alternatives.html', '/duolingo-for-coding.html'],
  'Learning to code': ['/how-to-learn-coding-online.html', '/best-free-python-apps.html', '/how-long-to-learn-python.html', '/are-coding-certificates-worth-it.html', '/learn-to-code-with-ai.html'],
  Tools: ['/tools.html', '/finish-date.html', '/coddy-claims.html', '/coddy-price-history.html'],
  'About this site': ['/guides.html', '/about.html', '/contact.html', '/advertise.html', '/disclosure.html', '/privacy.html', '/terms.html'],
};

const pages = JSON.parse(readFileSync('content/original/index.json', 'utf8')).filter(({ u }) => isIndexableRoute(u));
const byRoute = new Map(pages.map((page) => [page.u, page]));
const listed = Object.values(sections).flat();
for (const route of listed) if (!byRoute.has(route)) throw new Error(`llms.txt lists an unknown page: ${route}`);
for (const route of byRoute.keys()) if (listed.filter((r) => r === route).length !== 1) throw new Error(`llms.txt must list ${route} exactly once`);

const headers = ['/assets/fonts/*', '  Cache-Control: public, max-age=31536000, immutable', '/*', '  X-Content-Type-Options: nosniff'];
for (const { u } of pages) {
  const md = markdownRoute(u);
  writeFileSync(path.join('out', md), pageToMarkdown(readFileSync(path.join('out', u === '/' ? 'index.html' : u.slice(1)), 'utf8'), `${origin}${u}`));
  // Search engines should index the page, not its Markdown copy.
  headers.push(md, `  Link: <${origin}${u}>; rel="canonical"`);
}
writeFileSync('out/_headers', `${headers.join('\n')}\n`);

const intro = readFileSync('content/llms-intro.md', 'utf8').trim().replace('{status}', affiliateStatus(ref));
const lists = Object.entries(sections).map(([name, routes]) => `## ${name}\n\n${routes.map((route) =>
  `- [${byRoute.get(route).t}](${origin}${markdownRoute(route)}): ${byRoute.get(route).d}`).join('\n')}`);
writeFileSync('out/llms.txt', `# Compiled Opinion\n\n> ${byRoute.get('/').d}\n\nBase URL: ${origin}/\n\n${intro}\n\n${lists.join('\n\n')}\n`);
writeFileSync('out/robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`);
