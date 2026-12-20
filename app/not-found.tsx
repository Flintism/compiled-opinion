import type { Metadata } from 'next';
import { Shell } from '@/components/chrome/shell';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you asked for does not exist or has moved. Here are the Coddy guides, tools and comparisons people usually come to this site for.',
  robots: { index: false, follow: false },
};

const links = [
  ['/is-coddy-free/', 'Is Coddy free?', '“What does it cost?”'],
  ['/is-coddy-good-for-python/', 'Is Coddy good for Python?', '“Will it teach me?”'],
  ['/coddy-alternatives/', 'Coddy alternatives', '“What else should I look at?”'],
  ['/coddy-courses/', 'Every course, counted', '“What do I get, and how long does it take?”'],
];

export default function NotFound() {
  return (
    <Shell path="">
      <header className="pagehead">
        <h1>That page isn’t here</h1>
        <p className="lede">The link may be old, or the address has a typo. Nothing is broken on your side. These are the pages most readers are looking for.</p>
      </header>
      <div className="guidecards">
        {links.map(([href, title, meta]) => <a key={href} className="guidecard" href={href}><span className="g-title">{title}</span><span className="g-meta">{meta}</span></a>)}
      </div>
      <p className="headcta"><a className="cta" href="/">Go to the homepage</a></p>
    </Shell>
  );
}
