import { Children, Fragment, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { site } from '@/data/site';
import { MobileCta } from '@/components/chrome/mobile-cta';
import { DisclosureText } from '@/components/chrome/disclosure';
import { Shell } from '@/components/chrome/shell';
import { Toc } from '@/components/chrome/toc';
import { AffiliateLink, CtaCard, Source } from '@/components/mdx/affiliate-link';
import { Answer, Claim, Faq, KeyNum, KeyNums, PickIf, Price, ProsCons, Receipt, Table, Verdict, Versus } from '@/components/mdx/blocks';
import { BlogList } from '@/components/mdx/blog-list';
import { CoddyFacts } from '@/components/mdx/coddy-facts';
import { UdemyPick } from '@/components/mdx/udemy-pick';
import { CourseIndex } from '@/components/mdx/course-index';
import { FinishDateCalculator } from '@/components/mdx/finish-date-calculator';
import { GoalPicker } from '@/components/mdx/goal-picker';
import { FinishDateExamples } from '@/components/mdx/finish-date-examples';
import { MERCHANT_HOSTS, SPONSORED_REL, goHref, productName } from '@/lib/affiliates';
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

/** Hub rows are "[title](/x/): why" in MDX. The punctuation stays for screen readers, and .split shows the rest in its own column. */
function splitTitle(children: ReactNode) {
  const nodes = Children.toArray(children);
  const at = nodes.findIndex((n) => isValidElement<{ href?: string }>(n) && n.props.href !== undefined);
  const tail = nodes.slice(at + 1);
  const punct = typeof tail[0] === 'string' ? /^([:,]?)\s+|^[:,]/.exec(tail[0]) : null;
  if (at < 0 || !punct) return children;
  return [...nodes.slice(0, at + 1), <span className="sr-only" key="punct">{punct[0]}</span>, <span className="split" key="split">{(tail[0] as string).slice(punct[0].length)}{tail.slice(1)}</span>];
}

/** Splits the body at each h2, so on wide screens the heading can stay in its own column beside its text. */
function sections(nodes: ReactNode[], H2: unknown) {
  const out: { head?: ReactNode; body: ReactNode[] }[] = [{ body: [] }];
  for (const n of nodes) {
    if (isValidElement(n) && n.type === H2) out.push({ head: n, body: [] });
    else out.at(-1)!.body.push(n);
  }
  return out.filter(({ head, body }) => head || body.some((n) => typeof n !== 'string' || n.trim()));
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
    <div className="related wrap"><h2 id="continue-with">Continue with</h2>
      <div className="rows">
        {items.map(({ slug, why }) => <a key={slug} href={`/${slug}/`}><span className="g-title">{labelOf(slug)}</span><span className="g-meta">{why}</span></a>)}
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
    ...(fm.type === 'hub' && { li: ({ children, ...props }: ComponentProps<'li'>) => <li {...props}>{splitTitle(children)}</li> }),
    AffiliateLink, CtaCard, Source, Answer, Verdict, KeyNums, KeyNum, Claim, Table, ProsCons, PickIf, Price, CourseIndex, FinishDateCalculator, FinishDateExamples, CoddyFacts, UdemyPick, Versus, BlogList,
    // A sponsor paid for the whole post, so every link out of it is a paid link.
    ...(fm.sponsor && { a: (props: ComponentProps<'a'>) => (/^https?:/.test(props.href ?? '') ? <a {...props} rel={SPONSORED_REL} /> : <Link {...props} />) }),
    Receipt: (props: Omit<ComponentProps<typeof Receipt>, 'updated'>) => <Receipt {...props} updated={fm.dateModified} />,
    Faq: () => <Faq items={fm.faq ?? []} />,
  };

  // The opener (answer or verdict) sits beside the H1, above the contents, so lift it out of the body.
  const nodes = Children.toArray(Body({ components }).props.children);
  const isHero = (n: ReactNode) => isValidElement(n) && (n.type === Answer || n.type === Verdict);
  const lead = nodes.findIndex((n) => !isHero(n) && !(typeof n === 'string' && !n.trim()));
  const hero = nodes.slice(0, lead);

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
  const listed = (p: Page) => (slug === 'guides' ? !['home', 'legal', 'post'].includes(frontmatter(p).type) && !['guides', 'blog'].includes(slugOf(p)) && !frontmatter(p).noindex : frontmatter(p).hub === slug);
  const hubPages = fm.type === 'hub' ? allPages().filter(listed) : [];

  return (
    <Shell path={`/${slug ? `${slug}/` : ''}`} section={trailOf(fm.hub)[0] ?? slug}>
      <article className={`page-${slug || 'index'}`} data-type={fm.type}>
        <header className="pagehead wrap">
          <div className="head-main">
            {!home && <Breadcrumbs hub={fm.hub} title={fm.short ?? fm.title} />}
            {fm.sponsor && <p className="paid"><strong>Paid advertisement.</strong> {fm.sponsor} paid for this post. We wrote it, and it is not a review.</p>}
            {/* Hyphenated words ("learn-to-code") stay on one line. */}
            <h1>{fm.title.split(/(\S+-\S+)/).map((part, i) => (i % 2 ? <span className="nobr" key={i}>{part}</span> : part))}</h1>
          </div>
          <div className="head-side">
            {hero}
            <div className="chips">
              <span>Updated <time dateTime={fm.dateModified}>{formatDate(fm.dateModified)}</time></span>
              {article && <span>{readMinutes(page)} min read</span>}
              {article && <span>By {joinNames(fm.authors.map((a) => site.authors[a].name))}</span>}
            </div>
          </div>
          {/* Stays ahead of every /go/ link in DOM order. */}
          {names && <aside className="disclosure" data-nosnippet data-n={fm.products!.length} aria-label="Affiliate disclosure"><DisclosureText names={joinNames(names)} /></aside>}
          {home && <GoalPicker />}
        </header>
        <div className="art wrap">
          {article && (showToc || fm.hub) && (
            <div className="rail">
              {showToc && <Toc items={tocItems} />}
              {fm.hub && <MoreIn hub={fm.hub} slug={slug} />}
            </div>
          )}
          <div className="prose">
            {sections(nodes.slice(lead), components.h2).map(({ head, body }, i) => (
              <section className="sec" key={i}>{head && <div className="sec-head">{head}</div>}<div className="sec-body">{body}</div></section>
            ))}
            {fm.changelog && (
              <details className="changelog"><summary>What changed on this page</summary>
                <ul>{fm.changelog.map(({ date, text }) => <li key={date + text}><time dateTime={date}>{formatDate(date)}</time> {text}</li>)}</ul>
              </details>
            )}
          </div>
        </div>
        {fm.related && <RelatedGuides items={fm.related} />}
      </article>
      {mobile && bar && <MobileCta product={mobile} {...bar} href={goHref(mobile, 'mobile-bar', bar.path)} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(page, hubPages)).replace(/</g, '\\u003c') }} />
    </Shell>
  );
}
