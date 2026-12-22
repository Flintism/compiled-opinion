import type { ReactNode } from 'react';
import { site } from '../../data/site';
import { allPages, frontmatter, labelOf, slugOf } from '../../lib/pages';
import { SearchButton } from './search';
import { ThemeToggle } from './theme-toggle';

const Brand = () => <><span className="brand-mark font-mono text-primary" aria-hidden="true">{'{ }'}</span><span>Compiled <b>Opinion</b></span></>;
const brandClasses = 'inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-base font-extrabold sm:text-lg';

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

/** `section` is the hub slug of the current page (or its own slug for a hub): its nav item is marked as the current section. */
export function Shell({ path, section, children }: { path: string; section?: string; children: ReactNode }) {
  const current = (slug: string) => (`/${slug}/` === path ? 'page' : slug === section ? 'true' : undefined);
  return (
    <>
      <a className="skip absolute top-2 -left-[9999px] z-50 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:left-2" href="#content">Skip to content</a>
      <header className="site grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 border-b bg-card px-5 py-1.5 md:sticky md:top-0 md:z-30 md:flex md:h-[60px] md:gap-x-4 md:px-[max(1.25rem,calc((100%-64rem)/2))] md:py-0">
        <a className={`brand ${brandClasses}`} href="/"><Brand /></a>
        <nav aria-label="Sections" className="max-md:-mx-1.5 min-[400px]:max-md:-mx-3">
          {site.nav.map((slug) => <a key={slug} href={`/${slug}/`} aria-current={current(slug)} className="inline-flex min-h-11 items-center justify-center rounded-full px-1.5 text-[.8125rem] font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current]:bg-accent aria-[current]:font-semibold aria-[current]:text-accent-foreground min-[400px]:px-3 min-[400px]:text-sm max-md:rounded-none max-md:border-b-2 max-md:border-transparent max-md:aria-[current]:border-primary max-md:aria-[current]:bg-transparent md:min-h-9 lg:px-4">{labelOf(slug)}</a>)}
        </nav>
        <SearchButton />
        <ThemeToggle />
      </header>
      <main id="content" className="mx-auto w-full max-w-[66.5rem] px-5 pb-16">{children}</main>
      <footer className="border-t bg-card text-sm text-muted-foreground">
        <div className="mx-auto max-w-[66.5rem] px-5 py-10">
          <p className="flex flex-wrap items-center gap-x-3 text-foreground"><span className={brandClasses}><Brand /></span><span className="text-muted-foreground">{site.tagline}.</span></p>
          <p className="mt-1">Not affiliated with, endorsed by, or operated by Coddy, Scrimba, Udemy or any product we cover.</p>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 xl:grid-cols-6">
            {columns().map(({ label, slugs }) => (
              <nav className="foot-col" aria-label={label} key={label}>
                <p className="mb-1 text-xs font-bold tracking-wider text-foreground uppercase" aria-hidden="true">{label}</p>
                <ul>{slugs.map((slug) => <li key={slug}><a href={`/${slug}/`} aria-current={`/${slug}/` === path ? 'page' : undefined} className="inline-flex min-h-8 items-center py-1.5 leading-snug text-balance hover:text-foreground hover:underline aria-[current]:text-foreground">{labelOf(slug)}</a></li>)}</ul>
              </nav>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
