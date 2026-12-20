import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import defaultMdxComponents, { createRelativeLink } from 'fumadocs-ui/mdx';
import { source } from '@/lib/source';
import { canonicalUrl, siteName, siteUrl } from '@/lib/site';

type Props = { params: Promise<{ slug?: string[] }> };

async function getPage(params: Props['params']) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();
  return page;
}

export default async function Page({ params }: Props) {
  const page = await getPage(params);
  const { body: Body, toc } = await page.data.load();

  return (
    <DocsPage toc={toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <Body components={{ ...defaultMdxComponents, a: createRelativeLink(source, page) }} />
      </DocsBody>
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { url, data: { title, description } } = await getPage(params);
  const image = {
    url: new URL('assets/img/og-default.jpg', siteUrl('/')).href,
    width: 1200,
    height: 630,
    alt: 'Compiled Opinion',
  };
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(url) },
    openGraph: { title, description, type: 'website', siteName, url: siteUrl(url), images: [image] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
