// Shared by postbuild and the checks: every page's slug and validated frontmatter, read from content/pages.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { pageSchema } from '../lib/schema.ts';

export const loadPages = () => readdirSync('content/pages').filter((f) => f.endsWith('.mdx')).sort().map((file) => {
  const raw = readFileSync(`content/pages/${file}`, 'utf8');
  const [, yaml, body] = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [];
  if (!yaml) throw new Error(`${file}: no frontmatter`);
  const fm = pageSchema.parse(parse(yaml));
  const slug = file.replace(/\.mdx$/, '');
  return { file, raw, body, fm, slug: slug === 'index' ? '' : slug, route: slug === 'index' ? '/' : `/${slug}/` };
});
