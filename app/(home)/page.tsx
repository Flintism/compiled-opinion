import type { Metadata } from 'next';
import Link from 'next/link';
import { AffiliateCta, AffiliateDisclosure } from '@/components/affiliate';
import { canonicalUrl } from '@/lib/site';
import { source } from '@/lib/source';

export const metadata: Metadata = {
  title: 'Is Coddy worth it for beginners?',
  alternates: { canonical: canonicalUrl('/') },
};

export default function Home() {
  const guides = source.getPages().filter((page) => page.slugs[0] !== 'disclosure');
  const overview = guides.find((page) => page.slugs.length === 0);
  const orderedGuides = overview ? [overview, ...guides.filter((page) => page !== overview)] : guides;

  return (
    <div id="nd-main" className="decision-home" tabIndex={-1}>
      <section className="decision-hero" aria-labelledby="home-title">
        <div>
          <h1 id="home-title">Try Coddy before you pay.</h1>
          <p className="decision-lede">Practise coding in your browser. Start free and pay only if the limits get in your way.</p>
          <AffiliateDisclosure />
          <div className="decision-actions">
            <AffiliateCta source="home-hero" />
            <Link className="decision-compare" href="/docs/free-vs-paid/">Compare free and paid</Link>
          </div>
        </div>
        <aside className="trial-sheet" aria-labelledby="trial-title">
          <h2 id="trial-title">Your free-plan test</h2>
          <ol>
            <li><strong>Pick one course.</strong><span>Start with Python if you don’t already have a language in mind.</span></li>
            <li><strong>Write and run some code.</strong><span>Try a second exercise before deciding whether the format suits you.</span></li>
            <li><strong>Come back another day.</strong><span>Pay only if you want to keep practising and the free limit gets in your way.</span></li>
          </ol>
        </aside>
      </section>

      <section className="decision-guides" aria-labelledby="guides-title">
        <h2 id="guides-title">Coddy guides</h2>
        <ul>
          {orderedGuides.map((page) => (
            <li key={page.url}>
              <Link href={page.url}>
                <span className="guide-title">{page.data.title}</span>
                <span className="guide-description">{page.data.description}</span>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" /></svg>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <footer className="decision-footer">
        <span>Compiled Opinion is independent of Coddy.</span>
        <Link href="/docs/disclosure/">Affiliate disclosure</Link>
      </footer>
    </div>
  );
}
