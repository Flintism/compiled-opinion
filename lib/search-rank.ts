type Hit = { url: string; type: string; content: string; breadcrumbs?: string[] };

const STOP = new Set(['a', 'an', 'and', 'are', 'can', 'do', 'does', 'for', 'how', 'i', 'in', 'is', 'it', 'of', 'on', 'or', 'the', 'to', 'vs', 'what', 'which', 'with']);

/**
 * Search results as the dialog shows them: no text hits, at most two heading hits per page,
 * and pages ranked by name: the page whose label is the query, then pages whose title or label contains every query word,
 * then the rest in search order (a short legal page otherwise outranks the guide named for the query).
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
  const score = ([page]: T[]) => {
    const name = `${page.content} ${page.breadcrumbs?.[0] ?? ''}`.toLowerCase();
    return q && norm(page.breadcrumbs?.[0]) === q ? 2 : stems.length > 0 && stems.every((s) => name.includes(s)) ? 1 : 0;
  };
  return groups.map((g, i) => ({ g, i, s: score(g) })).sort((a, b) => b.s - a.s || a.i - b.i).flatMap(({ g }) => g).slice(0, max);
}
