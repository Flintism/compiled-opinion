import udemy from '../data/udemy-courses.json' with { type: 'json' };

export const PRODUCTS = ['coddy', 'scrimba', 'udemy'] as const;
export type Product = (typeof PRODUCTS)[number];
export const productName = { coddy: 'Coddy', scrimba: 'Scrimba', udemy: 'Udemy' } as const;

export const SPONSORED_REL = 'sponsored nofollow noopener';
export const isProduct = (value: unknown): value is Product => PRODUCTS.includes(value as Product);
export const isPlacement = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,40}$/.test(value);

/** Every hostname that counts as a merchant: raw links to these are not allowed in content. */
export const MERCHANT_HOSTS = ['coddy.tech', 'www.coddy.tech', 'link.coddy.tech', 'scrimba.com', 'www.scrimba.com', 'udemy.com', 'www.udemy.com', 'trk.udemy.com'];

const hosts = { coddy: 'https://coddy.tech', scrimba: 'https://scrimba.com', udemy: 'https://trk.udemy.com' } as const;
const udemyLinks = new Set((udemy as { courses: { url: string }[] }).courses.map(({ url }) => url));

/** Every lead carries this, so merchant reports show the site and the placement that sent it. */
export const SOURCE = 'compiledopinion';

/**
 * The final affiliate URL for a path on the merchant's own host. Shared by the site and the Worker.
 * Throws on anything that is not a plain absolute path on that host.
 */
export function buildAffiliateUrl(product: Product, path: string, placement = 'site'): string {
  const host = hosts[product];
  if (!host) throw new Error(`Unknown product: ${product}`);
  // new URL() would happily resolve "//evil.com" or "/\evil.com" to another host, so reject those first.
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(path)) {
    throw new Error(`Not a path on ${host}: ${path}`);
  }
  const url = new URL(path, host);
  if (url.origin !== host) throw new Error(`Not a path on ${host}: ${path}`);
  if (product === 'coddy') {
    // af_sub1 is the affiliate code; OneLink passes af_sub2/af_sub3 through to coddy.tech untouched (checked 21 Dec 2026).
    // OneLink sends any destination containing "javascript" to the App Store (checked 22 Dec 2026), so hide the word with %73 for "s"; coddy.tech decodes it.
    const destination = url.href.replace(/(java)(s)(cript)/gi, (_, a, s, b) => `${a}%${s.charCodeAt(0).toString(16).toUpperCase()}${b}`);
    return `https://link.coddy.tech/bvMS?af_web_dp=${encodeURIComponent(destination)}&af_sub1=trycoddy77&af_sub2=${SOURCE}&af_sub3=${placement}`;
  }
  if (product === 'scrimba') {
    url.searchParams.set('via', 'u463cffc');
    url.searchParams.set('utm_source', SOURCE);
    url.searchParams.set('utm_medium', 'affiliate');
    url.searchParams.set('utm_campaign', placement);
    return url.href;
  }
  // Udemy only pays on the exact tracking links copied from the partner dashboard.
  if (!udemyLinks.has(url.href)) throw new Error(`Not a listed Udemy tracking link: ${path}`);
  // Impact reports these as Sub ID 1 and 2.
  url.searchParams.set('subId1', SOURCE);
  url.searchParams.set('subId2', placement);
  return url.href;
}

/** Where a bad /go/ link ends up: the merchant's home page (through the builder where it pays), or our own home for an unknown product. */
export function fallbackUrl(product: unknown): string {
  if (product === 'coddy' || product === 'scrimba') return buildAffiliateUrl(product, '/');
  return product === 'udemy' ? 'https://www.udemy.com/' : '/';
}

/** The on-site link every merchant link in the page HTML uses. Validates at build time. */
export function goHref(product: Product, placement: string, path: string): string {
  if (!isPlacement(placement)) throw new Error(`Bad placement "${placement}"`);
  buildAffiliateUrl(product, path);
  return `/go/${product}/${placement}/?u=${encodeURIComponent(path).replace(/%2F/g, '/')}`;
}
