import type { ReactNode } from 'react';
import { SPONSORED_REL, goHref, type Product } from '../../lib/affiliates.ts';
import { CtaNote } from '../chrome/disclosure';
import { cardClasses } from '../ui/card-classes';

export const ctaCard = ['ctacard', cardClasses, 'my-6 flex flex-row flex-wrap content-start items-center gap-x-5 gap-y-3 p-5 max-md:[.ctacard+&]:mt-0 md:[.page-index_&]:flex-col md:[.page-index_&]:flex-nowrap md:[.page-index_&]:items-start lg:[.lead~.prose>&:first-child]:mt-0'].join(' ');
export const ctaCardText = 'ctacard-text min-w-0 flex-[1_1_16rem] [&>p]:m-0 [&>p+p]:mt-2 md:[.page-index_&]:flex-[1_0_auto]';
export const ctaNote = 'ctanote min-h-[1.4em] basis-full text-xs leading-snug text-muted-foreground md:[.page-index_&]:basis-auto';

/** The only way to link a merchant. `href` is a path on the merchant's site, never a full URL. */
export function AffiliateLink({ product, placement, href, className, children }: { product: Product; placement: string; href: string; className?: string; children: ReactNode }) {
  return <a className={className} href={goHref(product, placement, href)} rel={SPONSORED_REL} data-product={product} data-placement={placement}>{children}</a>;
}

/** Text card with one button; the note's min-height keeps the page from shifting when its text appears. */
export function CtaCard({ product, placement, href, title, children }: { product: Product; placement: string; href: string; title: string; children: ReactNode }) {
  return (
    <div className={ctaCard}>
      <div className={ctaCardText}>{children}</div>
      <AffiliateLink className="cta" product={product} placement={placement} href={href}>{title}</AffiliateLink>
      <small className={ctaNote} data-nosnippet><CtaNote /></small>
    </div>
  );
}

/** A citation to the merchant's own pages (help centre, terms). Not a commission link, so it carries no tracking. */
export function Source({ href, children }: { href: string; children: ReactNode }) {
  const url = new URL(href);
  if (!['coddy.tech', 'scrimba.com', 'www.udemy.com'].includes(url.hostname) || url.search || /^\/(landing|onboard)\b/.test(url.pathname)) {
    throw new Error(`<Source> is for plain citations, not ${href}`);
  }
  return <a href={href} rel="noopener">{children}</a>;
}
