type Hit = { url: string; type: string; content: string; breadcrumbs?: string[] };

const STOP = new Set(['a', 'an', 'and', 'are', 'can', 'do', 'does', 'for', 'how', 'i', 'in', 'is', 'it', 'of', 'on', 'or', 'the', 'to', 'vs', 'what', 'which', 'with']);

/**
 * Search results as the dialog shows them: no text hits, at most two heading hits per page,
 * and pages ranked by name: the page whose label is the query, then pages whose title or label contains every query word,
 * then pages whose name holds some query words (rarer words weigh more), then the rest in search order
 * (a short legal page otherwise outranks the guide named for the query).
 */
export function rankHits<T extends Hit>(items: T[], query: string, max = 12): T[] {
  const stems = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w)).map((w) => (w.length > 3 ? w.replace(/e?s$/, '') : w));
  const groups: T[][] = [];
  for (const item of items) {
    if (item.type === 'text' || !item.url) continue;
    if (item.type === 'page') groups.push([item]);
    else if (groups.length && groups[groups.length - 1].length < 3) groups[groups.length - 1].push(item);
  }
  const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const q = norm(query);
  const nameOf = ([page]: T[]) => `${page.content} ${page.breadcrumbs?.[0] ?? ''}`.toLowerCase();
  // A query word found in few page names says more than one found in many ("scrimba price": Scrimba is in one name, price in several).
  const weight = new Map(stems.map((s) => [s, 1 / Math.max(1, groups.filter((g) => nameOf(g).includes(s)).length)]));
  const score = (g: T[]) => {
    const name = nameOf(g);
    const hits = stems.filter((s) => name.includes(s));
    const partial = hits.reduce((sum, s) => sum + weight.get(s)!, 0);
    return q && norm(g[0].breadcrumbs?.[0]) === q ? 1000 : stems.length > 0 && hits.length === stems.length ? 100 + partial : partial;
  };
  return groups.map((g, i) => ({ g, i, s: score(g) })).sort((a, b) => b.s - a.s || a.i - b.i).flatMap(({ g }) => g).slice(0, max);
}
