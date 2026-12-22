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

/**
 * Hub cards are "[title](/x/): why" in MDX. The punctuation stays for screen readers and .split shows the rest as its own line.
 * Home link boxes are "**[title](/x/):** links", where only the colon is hidden.
 */
function splitTitle(children: ReactNode) {
  const nodes = Children.toArray(children);
  const at = nodes.findIndex((n) => isValidElement(n) && linkIn(n));
  const tail = nodes.slice(at + 1);
  const punct = typeof tail[0] === 'string' ? /^([:,]?)\s+|^[:,]/.exec(tail[0]) : null;
  if (at < 0 || !punct) return children;
  return [...nodes.slice(0, at + 1), <span className="sr-only" key="punct">{punct[0]}</span>, <span className="split" key="split">{(tail[0] as string).slice(punct[0].length)}{tail.slice(1)}</span>];
}

/** The link this node is, or wraps in <strong>. */
function linkIn(node: ReactElement): boolean {
  const { href, children } = node.props as { href?: string; children?: ReactNode };
  return href !== undefined || Children.toArray(children).some((c) => isValidElement<{ href?: string }>(c) && c.props.href !== undefined);
}

function Strong({ children, ...props }: ComponentProps<'strong'>) {
  const nodes = Children.toArray(children);
  const colon = nodes.length === 2 && isValidElement(nodes[0]) && nodes[1] === ':';
  return <strong {...props}>{colon ? [nodes[0], <span className="sr-only" key="c">:</span>] : children}</strong>;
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

const typeLabel: Record<string, string> = { review: 'Review', comparison: 'Comparison', alternatives: 'Alternatives', guide: 'Guide', tool: 'Tool' };

/** Other pages under the same hub, shown in the rail on wide screens. */
function MoreIn({ hub, slug }: { hub: string; slug: string }) {
  const items = allPages().filter((p) => frontmatter(p).hub === hub && slugOf(p) !== slug && !frontmatter(p).noindex);
  if (!items.length) return null;
  return (
    <nav className="related morein" aria-label={`More in ${labelOf(hub)}`}>
      <p>More in {labelOf(hub)}</p>
      <ul>{items.map((p) => <li key={slugOf(p)}><a href={`/${slugOf(p)}/`}>{labelOf(slugOf(p))}</a></li>)}</ul>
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
    h2: heading('h2'), h3: heading('h3'), a: Link, strong: Strong,
    ...(fm.type === 'hub' && {
      li: ({ children, ...props }: ComponentProps<'li'>) => <li {...props}>{splitTitle(children)}</li>,
      p: ({ children, ...props }: ComponentProps<'p'>) => {
        const [first] = Children.toArray(children);
        // Only the "[**Question?**](/x/): why" next step; other paragraphs are prose.
        const nextStep = isValidElement<{ children?: ReactNode }>(first) && Children.toArray(first.props.children).some((c) => isValidElement(c) && c.type === Strong);
        return <p {...props}>{nextStep ? splitTitle(children) : children}</p>;
      },
    }),
    AffiliateLink, CtaCard, Source, Answer, Verdict, KeyNums, KeyNum, Claim, Table, ProsCons, PickIf, Price, CourseIndex, FinishDateCalculator, FinishDateExamples, CoddyFacts, UdemyPick,
    Receipt: (props: Omit<ComponentProps<typeof Receipt>, 'updated'>) => <Receipt {...props} updated={fm.dateModified} />,
    Faq: () => <Faq items={fm.faq ?? []} variant={home ? 'cards' : 'plain'} />,
  };

  // The leading answer (and the home button) sit under the H1, above the disclosure and contents, so lift them out of the body.
  const nodes = Children.toArray(Body({ components }).props.children);
  const isHero = (n: ReactNode) => isValidElement<{ className?: string }>(n) && (n.type === Answer || n.props.className === 'herocta');
  const lead = nodes.findIndex((n) => !isHero(n) && !(typeof n === 'string' && !n.trim()));
  const hero = nodes.slice(0, lead);
  const rest = nodes.slice(lead);
  // A leading short answer goes ahead of the contents box on phones, so it sits outside the column the rail follows.
  const answerFirst = isValidElement(rest[0]) && rest[0].type === Verdict;
  const content = answerFirst ? rest.slice(1) : rest;

  const tocItems = toc.filter((t) => t.depth === 2).map((t) => ({ title: textOf(t.title), id: t.url.slice(1) }));
  if (fm.related) tocItems.push({ title: 'Continue with', id: 'continue-with' });
  const article = !home && fm.type !== 'hub';
  const showToc = article && tocItems.length >= 3;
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
      <article className={`page-${slug || 'index'}`} data-type={fm.type}>
        <header className="pagehead">
          {!home && <Breadcrumbs hub={fm.hub} title={fm.short ?? fm.title} />}
          <div className="chips" data-type={typeLabel[fm.type]}>
            <span>Updated <time dateTime={fm.dateModified}>{formatDate(fm.dateModified)}</time></span>
            <span>{readMinutes(page)} min read</span>
            <span>By {joinNames(fm.authors.map((a) => site.authors[a].name))}</span>
          </div>
          {/* Hyphenated words ("learn-to-code") stay on one line. */}
          <h1>{fm.title.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span className="nobr" key={i}>{part}</span> : part))}</h1>
          {hero}
          {/* Stays ahead of every /go/ link in DOM order. */}
          {names && <aside className="disclosure" data-nosnippet data-n={fm.products!.length} aria-label="Affiliate disclosure"><DisclosureText names={joinNames(names)} /></aside>}
        </header>
        <div className="art">
          {answerFirst && <div className="prose lead">{rest[0]}</div>}
          {article && (showToc || fm.hub) && (
            <div className="rail">
              {showToc && <Toc items={tocItems} />}
              {fm.hub && <MoreIn hub={fm.hub} slug={slug} />}
            </div>
          )}
          <div className="prose">
            {content}
            {fm.changelog && (
              <details className="changelog"><summary>What changed on this page</summary>
                <ul>{fm.changelog.map(({ date, text }) => <li key={date + text}><time dateTime={date}>{formatDate(date)}</time> {text}</li>)}</ul>
              </details>
            )}
            {fm.related && <RelatedGuides items={fm.related} />}
            {!fm.noindex && !home && <p className="updated"><span>Last updated: <time dateTime={fm.dateModified}>{formatDate(fm.dateModified)}</time></span></p>}
          </div>
        </div>
      </article>
      {mobile && bar && <MobileCta product={mobile} {...bar} href={goHref(mobile, 'mobile-bar', bar.path)} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(page, hubPages)).replace(/</g, '\\u003c') }} />
    </Shell>
  );
}
