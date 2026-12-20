import type { Metadata } from 'next';
import { Shell } from '@/components/chrome/shell';
import { OpenSearch } from '@/components/chrome/search';
import { site } from '@/data/site';
import { labelOf } from '@/lib/pages';

// Next adds <meta name="robots" content="noindex"> to the not-found page itself, so no robots field here.
export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you asked for does not exist or has moved. Search the site, or start from the Coddy review, Coddy alternatives, Learn to code or the calculator.',
};

// One reason per header section (site.nav), so the cards match the nav labels.
const why: Record<string, string> = {
  'coddy-review': 'Is Coddy worth it, and who should skip it',
  'coddy-alternatives': 'Other apps, matched to why you would leave Coddy',
  'how-to-learn-coding-online': 'A free-first route for complete beginners',
  'coddy-finish-date-calculator': 'When you would finish a course on Free or Plus',
};

export default function NotFound() {
  return (
    <Shell path="">
      <header className="pagehead">
        <h1>That page isn’t here</h1>
        <p className="lede">The link may be old, or the address has a typo. Search the site, or start from one of these sections.</p>
        <p className="headcta"><OpenSearch /><a className="cta cta-ghost" href="/guides/">See every guide</a></p>
      </header>
      <div className="guidecards">
        {site.nav.map((slug) => <a key={slug} className="guidecard" href={`/${slug}/`}><span className="g-title">{labelOf(slug)}</span><span className="g-meta">{why[slug]}</span></a>)}
      </div>
    </Shell>
  );
}
