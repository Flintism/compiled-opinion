import { Children, Fragment, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { site } from '@/data/site';
import { MobileCta } from '@/components/chrome/mobile-cta';
import { DisclosureText } from '@/components/chrome/disclosure';
import { Shell } from '@/components/chrome/shell';
import { Toc } from '@/components/chrome/toc';
import { AffiliateLink, CtaCard, Source } from '@/components/mdx/affiliate-link';
import { Answer, Claim, Faq, KeyNum, KeyNums, PickIf, Price, ProsCons, Receipt, Table, Verdict } from '@/components/mdx/blocks';
import { CoddyFacts } from '@/components/mdx/coddy-facts';
import { UdemyPick } from '@/components/mdx/udemy-pick';
import { CourseIndex } from '@/components/mdx/course-index';
import { FinishDateCalculator } from '@/components/mdx/finish-date-calculator';
import { FinishDateExamples } from '@/components/mdx/finish-date-examples';
import { MERCHANT_HOSTS, goHref, productName } from '@/lib/affiliates';
import { formatDate, joinNames } from '@/lib/format';
import { allPages, frontmatter, labelOf, mainCta, readMinutes, trailOf, slugOf, type Page } from '@/lib/pages';
import { jsonLd, pageMetadata } from '@/lib/seo';
import { source } from '@/lib/source';

type Props = { params: Promise<{ slug?: string[] }> };

export const dynamicParams = false;
export const generateStaticParams = () => source.generateParams();

const getPage = async (params: Props['params']) => source.getPage((await params).slug) ?? notFound();

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return pageMetadata(await getPage(params));
}

const textOf = (node: ReactNode): string => Children.toArray(node).map((n) => typeof n === 'string' || typeof n === 'number' ? String(n)
  : isValidElement<{ children?: ReactNode }>(n) ? textOf(n.props.children) : '').join('');

function Link({ href = '', ...props }: ComponentProps<'a'>) {
  let host = '';
  try { host = new URL(href).hostname; } catch { /* a relative link */ }
  if (MERCHANT_HOSTS.includes(host)) throw new Error(`Merchant link in content: ${href}. Use <AffiliateLink> or <Source>.`);
  return <a href={href} rel={host ? 'noopener' : undefined} {...props} />;
}

function Breadcrumbs({ hub, title }: { hub?: string; title: string }) {
  const sep = <span className="sep" aria-hidden="true">/</span>;
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <a href="/">Home</a>{sep}
      {trailOf(hub).map((h) => <Fragment key={h}><a href={`/${h}/`}>{labelOf(h)}</a>{sep}</Fragment>)}
      <span aria-current="page">{title}</span>
    </nav>
  );
}

function RelatedGuides({ items }: { items: { slug: string; why: string }[] }) {
  return (
    <div className="related"><h2 id="continue-with">Continue with</h2>
      <div className="relatedlinks">
        {items.map(({ slug, why }) => {
          return <a key={slug} href={`/${slug}/`}><span className="g-title">{labelOf(slug)}</span><span className="g-meta">{why}</span></a>;
        })}
      </div>
    </div>
  );
}

export default async function Page({ params }: Props) {
  const page: Page = await getPage(params);
  const fm = frontmatter(page);
  const slug = slugOf(page);
  const home = fm.type === 'home';
  const { body, toc } = await page.data.load();
  // The MDX types pull in a foreign JSX namespace; this is the plain React shape.
  const Body = body as unknown as (props: { components: object }) => ReactElement<{ children: ReactNode }>;

  const heading = (Tag: 'h2' | 'h3') => function Heading({ id, children }: ComponentProps<'h2'>) {
    return <Tag id={id}>{children}{Tag === 'h2' && id && !home && <a className="anchor" href={`#${id}`} aria-label={`Link to section: ${textOf(children)}`}>#</a>}</Tag>;
  };
  const components = {
    h2: heading('h2'), h3: heading('h3'), a: Link,
    AffiliateLink, CtaCard, Source, Answer, Verdict, KeyNums, KeyNum, Claim, Table, ProsCons, PickIf, Price, CourseIndex, FinishDateCalculator, FinishDateExamples, CoddyFacts, UdemyPick,
    Receipt: (props: Omit<ComponentProps<typeof Receipt>, 'updated'>) => <Receipt {...props} updated={fm.dateModified} />,
    Faq: () => <Faq items={fm.faq ?? []} variant={home ? 'cards' : 'plain'} />,
  };

  // The home page's answer and button sit inside the pagehead band, so lift them out of the body.
  let content: ReactNode = <Body components={components} />;
  let hero: ReactNode[] = [];
  if (home) {
    const nodes = Children.toArray(Body({ components }).props.children);
    const isHero = (n: ReactNode) => isValidElement<{ className?: string }>(n) && (n.type === Answer || n.props.className === 'herocta');
    const lead = nodes.findIndex((n) => !isHero(n) && !(typeof n === 'string' && !n.trim()));
    hero = nodes.slice(0, lead);
    content = nodes.slice(lead);
  }

  const tocItems = toc.filter((t) => t.depth === 2).map((t) => ({ title: textOf(t.title), id: t.url.slice(1) }));
  if (fm.related) tocItems.push({ title: 'Continue with', id: 'continue-with' });
  const showToc = !home && fm.type !== 'hub' && tocItems.length >= 3;
  const names = fm.products?.map((p) => productName[p]);
  // The phone bar promotes one product, so it stays off where several are presented as equal routes.
  // Udemy has no single page to send a phone bar to, so it never gets one.
  const mobile = fm.primaryProduct && fm.primaryProduct !== 'udemy' && !['comparison', 'alternatives'].includes(fm.type) && (fm.products?.length ?? 0) <= 1 ? fm.primaryProduct : undefined;
  const main = mobile && mainCta(page, mobile);
  const bar = mobile && { ...site.cta[mobile], ...(main && { path: main.href, label: main.title }) };
  // /guides/ lists every guide; other hubs list their own spokes.
  const listed = (p: Page) => (slug === 'guides' ? !['home', 'legal'].includes(frontmatter(p).type) && slugOf(p) !== 'guides' && !frontmatter(p).noindex : frontmatter(p).hub === slug);
  const hubPages = fm.type === 'hub' ? allPages().filter(listed) : [];

  return (
    <Shell path={`/${slug ? `${slug}/` : ''}`} section={trailOf(fm.hub)[0] ?? slug}>
      <article className={`page-${slug || 'index'}`}>
        <header className={`pagehead${home ? ' pagehead--hero' : ''}`}>
          {!home && <Breadcrumbs hub={fm.hub} title={fm.short ?? fm.title} />}
          {names && <aside className="disclosure" data-nosnippet aria-label="Affiliate disclosure"><DisclosureText names={joinNames(names)} /></aside>}
          <div className="chips">
            <span className="chip chip-neutral">Updated <time dateTime={fm.dateModified}>{formatDate(fm.dateModified)}</time></span>
            <span className="chip chip-neutral">{readMinutes(page)} min read</span>
            <span className="chip chip-neutral">By {joinNames(fm.authors.map((a) => site.authors[a].name))}</span>
          </div>
          {/* Hyphenated words ("learn-to-code") stay on one line. */}
          <h1>{fm.title.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span className="nobr" key={i}>{part}</span> : part))}</h1>
          {hero}
        </header>
        {showToc && <Toc items={tocItems} />}
        {content}
        {fm.changelog && (
          <details className="changelog"><summary>What changed on this page</summary>
            <ul>{fm.changelog.map(({ date, text }) => <li key={date + text}><time dateTime={date}>{formatDate(date)}</time> {text}</li>)}</ul>
          </details>
        )}
        {fm.related && <RelatedGuides items={fm.related} />}
        {!fm.noindex && fm.type !== 'home' && <p className="updated"><span>Last updated: <time dateTime={fm.dateModified}>{formatDate(fm.dateModified)}</time></span></p>}
      </article>
      {mobile && bar && <MobileCta product={mobile} {...bar} href={goHref(mobile, 'mobile-bar', bar.path)} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(page, hubPages)).replace(/</g, '\\u003c') }} />
    </Shell>
  );
}
