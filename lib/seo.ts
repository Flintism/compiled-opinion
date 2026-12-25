import type { Metadata } from 'next';
import { site } from '../data/site.ts';
import { isoTimestamp } from './format.ts';
import { origin } from './origin.mjs';
import { productName } from './affiliates.ts';
import { categories } from './courses.ts';
import { frontmatter, slugOf, urlOf, type Page, labelOf, trailOf } from './pages.ts';

const ARTICLE_TYPES = ['guide', 'review', 'comparison', 'alternatives', 'post'];
export const ogImageUrl = (slug: string) => `${origin}/og/${slug || 'index'}.png`;
const productUrl = { coddy: 'https://coddy.tech/', scrimba: 'https://scrimba.com/', udemy: 'https://www.udemy.com/' } as const;

export function pageMetadata(page: Page): Metadata {
  const fm = frontmatter(page);
  const slug = slugOf(page);
  const url = urlOf(slug);
  const image = { url: ogImageUrl(slug), width: 1200, height: 630, alt: fm.title };
  return {
    title: { absolute: fm.seoTitle },
    description: fm.description,
    // Points agents at the page's .md copy (written by postbuild for indexable pages; same path rule as markdownRoute).
    alternates: { canonical: url, ...(!fm.noindex && { types: { 'text/markdown': `${origin}/${slug || 'index'}.md` } }) },
    robots: fm.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: ARTICLE_TYPES.includes(fm.type) ? 'article' : 'website',
      title: fm.seoTitle,
      description: fm.description,
      url,
      siteName: site.name,
      locale: 'en_GB',
      images: [image],
      ...(ARTICLE_TYPES.includes(fm.type) && { publishedTime: isoTimestamp(fm.datePublished), modifiedTime: isoTimestamp(fm.dateModified) }),
    },
    twitter: { card: 'summary_large_image', title: fm.seoTitle, description: fm.description, images: [image.url] },
  };
}

/** Plain text of an FAQ answer: the [text](/link/) markup the visible page renders as links. */
export const plainText = (markdown: string) => markdown.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** One @graph per page, with stable @ids. */
export function jsonLd(page: Page, hubPages: Page[]) {
  const fm = frontmatter(page);
  const slug = slugOf(page);
  const url = urlOf(slug);
  const id = (suffix: string) => ({ '@id': `${url}${suffix}` });
  const orgId = { '@id': `${origin}/#organization` };
  const authors = fm.authors.map((a) => ({ '@id': `${origin}/about/#${a}` }));
  const crumbs = [{ name: 'Home', url: urlOf('') }, ...trailOf(fm.hub).map((h) => ({ name: labelOf(h), url: urlOf(h) })), ...(slug ? [{ name: fm.short ?? fm.title, url }] : [])];
  const list = (items: { name: string; url: string }[]) => ({
    '@type': 'ItemList',
    itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, url: item.url })),
  });
  const pageType = fm.type === 'hub' ? 'CollectionPage' : slug === 'about' ? 'AboutPage' : slug === 'contact' ? 'ContactPage' : 'WebPage';

  const graph: Record<string, unknown>[] = [
    { '@type': 'Organization', '@id': `${origin}/#organization`, name: site.name, url: `${origin}/`, founder: Object.values(site.authors).map((a) => ({ '@id': `${origin}/about/#${a.id}` })) },
    { '@type': 'WebSite', '@id': `${origin}/#website`, name: site.name, url: `${origin}/`, description: site.tagline, publisher: orgId, inLanguage: 'en' },
    ...Object.values(site.authors).map((a) => ({
      '@type': 'Person', '@id': `${origin}/about/#${a.id}`, name: a.name, url: `${origin}/about/`, jobTitle: a.role,
      ...(a.sameAs.length && { sameAs: a.sameAs }), worksFor: orgId,
    })),
    {
      '@type': pageType, ...id('#webpage'), url, name: fm.title, description: fm.description, inLanguage: 'en',
      isPartOf: { '@id': `${origin}/#website` }, breadcrumb: id('#breadcrumb'),
      primaryImageOfPage: { '@type': 'ImageObject', url: ogImageUrl(slug), width: 1200, height: 630 },
      datePublished: isoTimestamp(fm.datePublished), dateModified: isoTimestamp(fm.dateModified),
    },
    { '@type': 'BreadcrumbList', ...id('#breadcrumb'), itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })) },
  ];
  if (ARTICLE_TYPES.includes(fm.type)) {
    graph.push({
      '@type': 'Article', ...id('#article'), headline: fm.title, description: fm.description, mainEntityOfPage: id('#webpage'),
      image: ogImageUrl(slug), author: authors, publisher: orgId, isPartOf: id('#webpage'),
      datePublished: isoTimestamp(fm.datePublished), dateModified: isoTimestamp(fm.dateModified),
      ...(fm.sponsor && { sponsor: { '@type': 'Organization', name: fm.sponsor } }),
      about: fm.products?.map((p) => ({ '@type': 'Thing', name: productName[p], url: productUrl[p] })),
    });
  }
  if (fm.type === 'alternatives' && fm.options) graph.push({ ...list(fm.options.map((o) => ({ name: o.name, url: `${url}#${o.anchor}` }))), ...id('#list') });
  if (fm.type === 'tool') graph.push({ '@type': 'WebApplication', ...id('#app'), name: fm.title, url, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', isAccessibleForFree: true });
  if (fm.type === 'hub') {
    // The course hub's items are its course groups; the other hubs list their spokes.
    const items = slug === 'coddy-courses' ? categories.map((g) => ({ name: g.name, url: `${url}#${g.id}` })) : hubPages.map((p) => ({ name: frontmatter(p).title, url: urlOf(slugOf(p)) }));
    graph.push({ ...list(items), ...id('#list') });
  }
  if (fm.faq) {
    graph.push({
      '@type': 'FAQPage', ...id('#faq'), isPartOf: id('#webpage'),
      mainEntity: fm.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: plainText(a) } })),
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}
