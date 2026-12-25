import type { Metadata } from 'next';
import { Shell } from '@/components/chrome/shell';
import { OpenSearch } from '@/components/chrome/search';
import { site } from '@/data/site';
import { labelOf } from '@/lib/pages';

// Next adds <meta name="robots" content="noindex"> to the not-found page itself, so no robots field here.
export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you asked for does not exist or has moved. Search the site, or start from Learn to code, Reviews, Compare, Tools or the Blog.',
};

// One reason per header section (site.nav), so the cards match the nav labels.
const why: Record<string, string> = {
  'how-to-learn-coding-online': 'Free and paid routes, by goal',
  reviews: 'Coddy, Scrimba and Udemy: who each one suits',
  compare: 'Apps and courses side by side, with dated prices',
  tools: 'Finish-date calculator, course search and facts',
  blog: 'What we tested, counted and found out',
};

export default function NotFound() {
  return (
    <Shell path="">
      <div className="page-404">
        <header className="pagehead wrap">
          <h1>That page isn’t here</h1>
          <div className="head-side">
            <p className="lede">The link may be old, or the address has a typo.</p>
            <p className="headcta"><OpenSearch /><a className="cta cta-ghost" href="/guides/">See every guide</a></p>
          </div>
        </header>
        <div className="rows wrap">
          {site.nav.map((slug) => <a key={slug} href={`/${slug}/`}><span className="g-title">{labelOf(slug)}</span><span className="g-meta">{why[slug]}</span></a>)}
        </div>
      </div>
    </Shell>
  );
}
