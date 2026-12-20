import coddy from '@/data/coddy.json';
import { site } from '@/data/site';
import { origin } from '@/lib/origin.mjs';

export const dynamic = 'force-static';

export const GET = () => Response.json({
  site: origin,
  name: site.name,
  updated: coddy.facts.map((f) => f.checkedAt).sort().at(-1),
  facts: coddy.facts,
});
