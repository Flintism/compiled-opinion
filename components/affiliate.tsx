import Link from 'next/link';

export function ReferralStatus() {
  return process.env.CODDY_AFFILIATE_REF?.trim()
    ? 'We may earn a commission if you buy through a Coddy referral link.'
    : 'The Coddy links in these guides do not use an affiliate referral code.';
}

export function AffiliateDisclosure() {
  return (
    <p className="affiliate-disclosure">
      <ReferralStatus />{' '}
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
