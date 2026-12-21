import { buildAffiliateUrl, fallbackUrl, isPlacement, isProduct } from '../lib/affiliates.ts';

// Minimal shapes of the bindings, so no extra type package is needed.
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  CLICKS?: { writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void };
}

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
const redirect = (location: string) => new Response(null, { status: 302, headers: { ...headers, Location: location } });

/** /go/<product>/<placement>/?u=<path> counts the click, then 302s to the affiliate URL. Never an open redirect. */
export function handleGo(request: Request, env: Pick<Env, 'CLICKS'>): Response {
  const url = new URL(request.url);
  const [, , product, placement] = url.pathname.split('/');
  try {
    if (!isProduct(product) || !isPlacement(placement)) throw new Error('bad link');
    const target = buildAffiliateUrl(product, url.searchParams.get('u') ?? '', placement);
    let from = '';
    try { from = new URL(request.headers.get('referer') ?? '').pathname.slice(0, 120); } catch { /* no referer */ }
    const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? '';
    env.CLICKS?.writeDataPoint({ blobs: [product, placement, from, country], doubles: [1], indexes: [`${product}:${placement}`] });
    return redirect(target);
  } catch {
    return redirect(fallbackUrl(product));
  }
}

export default {
  fetch(request: Request, env: Env): Promise<Response> | Response {
    return new URL(request.url).pathname.startsWith('/go/') ? handleGo(request, env) : env.ASSETS.fetch(request);
  },
};
