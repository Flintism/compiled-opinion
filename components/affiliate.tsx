import Link from 'next/link';

export function AffiliateDisclosure() {
  return (
    <p className="affiliate-disclosure">
      We may earn a commission if you buy through our Coddy links, at no extra cost to you.{' '}
      <Link href="/docs/disclosure/" prefetch={false}>Affiliate disclosure</Link>
    </p>
  );
}

export function AffiliateCta({ source }: { source: string }) {
  const url = new URL('https://coddy.tech/onboard');
  const referral = process.env.CODDY_AFFILIATE_REF?.trim();
  if (referral) {
    url.searchParams.set('ref', referral);
    url.searchParams.set('sub', source);
  }

  return <a className="affiliate-cta" href={url.href} rel={referral ? 'sponsored nofollow' : undefined}>Try Coddy free</a>;
}
