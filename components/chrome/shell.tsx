import type { ReactNode } from 'react';
import { site } from '../../data/site';
import { allPages, frontmatter, labelOf, slugOf } from '../../lib/pages';
import { SearchButton } from './search';
import { ThemeToggle } from './theme-toggle';

/** app/icon.svg, drawn as a key. */
const Brand = () => (
  <>
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect y="3" width="32" height="29" rx="7" fill="#2f1696" /><rect width="32" height="28" rx="7" fill="#4f2bd6" /><path d="M12.5 7H9v14h3.5M19.5 7H23v14h-3.5M13.5 14h5" fill="none" stroke="#ffd84d" strokeWidth="2.6" /></svg>
    <span>Compiled Opinion</span>
  </>
);

/** The pages under a hub, hub first, read from frontmatter so a new page lists itself. */
const cluster = (...hubs: string[]) => allPages().filter((p) => !frontmatter(p).noindex && hubs.includes(frontmatter(p).hub ?? '')).map(slugOf);
const columns = () => {
  const [learn, reviews, compare, tools] = site.nav;
  const cols = [
    { label: labelOf(learn), slugs: [learn, ...cluster(learn)] },
    { label: labelOf(reviews), slugs: [reviews, ...cluster(reviews, 'coddy-review')] },
    { label: labelOf(compare), slugs: [compare, ...cluster(compare)] },
    { label: labelOf(tools), slugs: [tools, ...cluster(tools)] },
  ];
  return [...cols, ...site.footer];
};

/** `section` is the hub slug of the current page (or its own slug for a hub, '' at home). It marks the nav item and picks the page's colour (--band). */
export function Shell({ path, section, children }: { path: string; section?: string; children: ReactNode }) {
  const current = (slug: string) => (`/${slug}/` === path ? 'page' : slug === section ? 'true' : undefined);
  return (
    <div className="page" data-section={section === '' ? 'home' : section}>
      <a className="skip" href="#content">Skip to content</a>
      <header className="site wrap">
        <a className="brand" href="/"><Brand /></a>
        <nav aria-label="Sections">
          {site.nav.map((slug) => <a key={slug} href={`/${slug}/`} aria-current={current(slug)}>{labelOf(slug)}</a>)}
        </nav>
        <SearchButton />
        <ThemeToggle />
      </header>
      <main id="content">{children}</main>
      <footer className="wrap">
        <div className="foot-top">
          <a className="brand" href="/"><Brand /></a>
          <p>Independent. Not affiliated with, endorsed by, or operated by Coddy, Scrimba, Udemy or any product we cover.</p>
        </div>
        <div className="foot-cols">
          {columns().map(({ label, slugs }) => (
            <nav className="foot-col" aria-label={label} key={label}>
              <p aria-hidden="true">{label}</p>
              <ul>{slugs.map((slug) => <li key={slug}><a href={`/${slug}/`} aria-current={`/${slug}/` === path ? 'page' : undefined}>{labelOf(slug)}</a></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
    </div>
  );
}
