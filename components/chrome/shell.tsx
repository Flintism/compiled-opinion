import type { ReactNode } from 'react';
import { site } from '../../data/site';
import { labelOf } from '../../lib/pages';
import { Progress } from './progress';
import { SearchButton } from './search';
import { ThemeToggle } from './theme-toggle';


const Brand = () => <><span className="brand-mark" aria-hidden="true">{'{ }'}</span>Compiled <b>Opinion</b></>;

/** `section` is the hub slug of the current page (or its own slug for a hub): its nav item is marked as the current section. */
export function Shell({ path, section, children }: { path: string; section?: string; children: ReactNode }) {
  const current = (slug: string) => (`/${slug}/` === path ? 'page' : slug === section ? 'true' : undefined);
  return (
    <>
      <Progress />
      <a className="skip" href="#content">Skip to content</a>
      <header className="site">
        <a className="brand" href="/"><Brand /></a>
        <nav aria-label="Sections">
          {site.nav.map((slug) => <a key={slug} href={`/${slug}/`} aria-current={current(slug)}>{labelOf(slug)}</a>)}
        </nav>
        <SearchButton />
        <ThemeToggle />
      </header>
      <main id="content">{children}</main>
      <footer>
        <p className="foot-brand"><Brand /><span className="tagline">{site.tagline}</span></p>
        <p className="foot-indep">Independent. Not affiliated with, endorsed by, or operated by Coddy, Scrimba or any product we cover.</p>
        <div className="foot-cols">
          {site.footer.map(({ label, slugs }) => (
            <nav className="foot-col" aria-label={label} key={label}>
              <ul>{slugs.map((slug) => <li key={slug}><a href={`/${slug}/`} aria-current={`/${slug}/` === path ? 'page' : undefined}>{labelOf(slug)}</a></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
    </>
  );
}
