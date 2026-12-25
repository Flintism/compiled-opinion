// Fast per-file check that needs no `next build`: compiles each MDX the way the site does (GFM + fumadocs heading ids),
// validates frontmatter with the site's own zod schema, and rejects unknown components and raw merchant links.
// Usage: node scripts/check-mdx.mjs content/pages/foo.mdx [...]
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { compile } from '@mdx-js/mdx';
import { remarkGfm, remarkHeading } from 'fumadocs-core/mdx-plugins';
import { pageSchema } from '../lib/schema.ts';
import { MERCHANT_HOSTS } from '../lib/affiliates.ts';

const COMPONENTS = new Set(['Answer', 'Verdict', 'KeyNums', 'KeyNum', 'Claim', 'Table', 'ProsCons', 'PickIf', 'Price', 'Receipt', 'AffiliateLink', 'CtaCard', 'Source', 'Faq', 'CourseIndex', 'FinishDateCalculator', 'FinishDateExamples', 'CoddyFacts', 'UdemyPick', 'Versus', 'BlogList']);
let failed = 0;

for (const file of process.argv.slice(2)) {
  const errors = [];
  try {
    const raw = readFileSync(file, 'utf8');
    const [, yaml, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
    if (!yaml) throw new Error('no frontmatter');
    const fm = pageSchema.safeParse(parse(yaml));
    if (!fm.success) errors.push(...fm.error.issues.map((i) => `frontmatter ${i.path.join('.')}: ${i.message}`));
    await compile('\n'.repeat(raw.length - body.length ? raw.slice(0, raw.length - body.length).split('\n').length - 1 : 0) + body, { remarkPlugins: [remarkGfm, [remarkHeading, { generateToc: false }]] });
    for (const [, name] of body.matchAll(/<([A-Z]\w*)/g)) if (!COMPONENTS.has(name)) errors.push(`unknown component <${name}>`);
    if (/<Faq \/>/.test(body) !== !!(fm.success && fm.data.faq)) errors.push('<Faq /> and frontmatter faq[] must appear together');
    const stripped = body.replace(/<Source href="[^"]*"/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const host of MERCHANT_HOSTS) if (new RegExp(`(?<![/\\w.:-])https?://${host.replace(/\./g, '\\.')}`).test(stripped)) errors.push(`raw merchant link to ${host} (use AffiliateLink or Source)`);
    for (const [, href] of body.matchAll(/<Source href="([^"]*)"/g)) {
      const u = new URL(href);
      if (u.search || /^\/(landing|onboard)\b/.test(u.pathname)) errors.push(`<Source> not allowed for ${href}`);
    }
  } catch (e) {
    errors.push(`compile: ${String(e.message ?? e).split('\n')[0]}${e.line ? ` (line ${e.line})` : ''}`);
  }
  if (errors.length) { failed++; console.error(`FAIL ${file}\n${errors.map((e) => `  - ${e}`).join('\n')}`); } else console.log(`ok   ${file}`);
}
process.exit(failed ? 1 : 0);
