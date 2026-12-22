import coddy from '@/data/coddy.json';
import { site } from '@/data/site';
import { origin } from '@/lib/origin.mjs';

export const dynamic = 'force-static';

export const GET = () => Response.json({
  site: origin,
  name: site.name,
  updated: coddy.facts.map((f) => f.checkedAt).sort().at(-1),
  // Agents may read this file alone, so on-site sources become absolute URLs.
  facts: coddy.facts.map((f) => (f.source?.startsWith('/') ? { ...f, source: origin + f.source } : f)),
});
