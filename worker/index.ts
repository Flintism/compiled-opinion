import { buildAffiliateUrl, fallbackUrl, isPlacement, isProduct } from '../lib/affiliates.ts';

// Minimal shapes of the bindings, so no extra type package is needed.
interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  CLICKS?: { writeDataPoint(point: { blobs?: string[]; doubles?: number[]; indexes?: string[] }): void };
}

const headers = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
// Link unfurlers, crawlers and scripts still get the redirect, but are not counted as clicks.
const BOTS = /bot|crawl|spider|preview|slack|discord|facebookexternalhit|whatsapp|telegram|skype|curl|wget|python-requests|headless/i;
const redirect = (location: string) => new Response(null, { status: 302, headers: { ...headers, Location: location } });

/** /go/<product>/<placement>/?u=<path> counts the click, then 302s to the affiliate URL. Never an open redirect. */
export function handleGo(request: Request, env: Pick<Env, 'CLICKS'>): Response {
  const url = new URL(request.url);
  const [, , product, placement] = url.pathname.split('/');
  try {
    if (!isProduct(product) || !isPlacement(placement)) throw new Error('bad link');
    const target = buildAffiliateUrl(product, url.searchParams.get('u') ?? '', placement);
    if (request.method === 'GET' && !BOTS.test(request.headers.get('user-agent') ?? '')) {
      let from = '';
      try { from = new URL(request.headers.get('referer') ?? '').pathname.slice(0, 120); } catch { /* no referer */ }
      const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? '';
      const u = (url.searchParams.get('u') ?? '').slice(0, 120);
      // Analytics must never cost the reader the deep link they clicked.
      try { env.CLICKS?.writeDataPoint({ blobs: [product, placement, from, country, u], doubles: [1], indexes: [`${product}:${placement}`] }); } catch { /* not counted */ }
    }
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
