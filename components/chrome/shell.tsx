import type { ReactNode } from 'react';
import { site } from '../../data/site';
import { Progress } from './progress';
import { SearchButton } from './search';
import { ThemeToggle } from './theme-toggle';

const nav = [...Object.entries(site.hubs).map(([slug, label]) => [`/${slug}/`, label]), ['/coddy-finish-date-calculator/', 'Calculator']];
const footer = {
  'Guides': [['/guides/', 'Guides']],
  'About this site': [['/about/', 'About'], ['/contact/', 'Contact'], ['/advertise/', 'Advertise']],
  'Legal': [['/disclosure/', 'Disclosure'], ['/privacy/', 'Privacy'], ['/terms/', 'Terms']],
};

const Brand = () => <><span className="brand-mark" aria-hidden="true">{'{ }'}</span>Compiled <b>Opinion</b></>;

export function Shell({ path, children }: { path: string; children: ReactNode }) {
  return (
    <>
      <Progress />
      <a className="skip" href="#content">Skip to content</a>
      <header className="site">
        <a className="brand" href="/"><Brand /></a>
        <nav aria-label="Sections">
          {nav.map(([href, label]) => <a key={href} href={href} aria-current={href === path ? 'page' : undefined}>{label}</a>)}
        </nav>
        <SearchButton />
        <ThemeToggle />
      </header>
      <main id="content">{children}</main>
      <footer>
        <p className="foot-brand"><Brand /><span className="tagline">{site.tagline}</span></p>
        <p className="foot-indep">Independent. Not affiliated with, endorsed by, or operated by Coddy.</p>
        <div className="foot-cols">
          {Object.entries(footer).map(([label, links]) => (
            <nav className="foot-col" aria-label={label} key={label}>
              <ul>{links.map(([href, text]) => <li key={href}><a href={href} aria-current={href === path ? 'page' : undefined}>{text}</a></li>)}</ul>
            </nav>
          ))}
        </div>
      </footer>
    </>
  );
}
