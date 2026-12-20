export const siteName = 'Compiled Opinion';
export const siteDescription = 'Independent guides to Coddy for beginners. Find out what to try for free and when it might make sense to pay.';

export const publicBuild = process.env.SITE_PUBLIC === '1';

export function canonicalUrl(route: string): string | undefined {
  if (!publicBuild) return undefined;
  return siteUrl(route);
}

export function siteUrl(route: string): string {
  const origin = new URL(process.env.SITE_ORIGIN || 'https://flintism.github.io');
  if (origin.protocol !== 'https:' || origin.href !== `${origin.origin}/`) {
    throw new Error('SITE_ORIGIN must be an HTTPS origin without a path, query, or credentials.');
  }

  const pathname = `${process.env.NEXT_PUBLIC_SITE_BASE_PATH || ''}${route.endsWith('.html') ? route : route.replace(/\/?$/, '/')}`;
  return `${origin.origin}${pathname}`;
}
