import Link from 'next/link';

export function ReferralStatus() {
  return process.env.CODDY_AFFILIATE_REF?.trim()
    ? 'Links to Coddy are affiliate links. I may earn a commission if you subscribe.'
    : 'Links to Coddy carry no affiliate code, so I earn nothing from them.';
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
