import { readFileSync } from 'node:fs';
import path from 'node:path';

export const dynamic = 'force-static';

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8');

// MiniSearch plus the shared matching code (export keywords stripped), so the browser and check-search run the same options.
export function GET() {
  const body = `${read('node_modules/minisearch/dist/umd/index.js')}\n${read('lib/search-core.mjs').replace(/^export /gm, '')}\nwindow.CoSearch={makeIndex:makeIndex,search:search,startHere:startHere};\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
