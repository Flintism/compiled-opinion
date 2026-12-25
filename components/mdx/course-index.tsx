import { categories } from '../../lib/courses';
import { badgeVariants } from '@/components/ui/badge';
import { cardClasses } from '@/components/ui/card-classes';
import { AffiliateLink } from './affiliate-link';
import { CourseFilter } from './course-filter';

/** Every course by category. Complete without JavaScript; the filter island only hides rows. */
export function CourseIndex() {
  return (
    <div className="cidx-wrap">
      <CourseFilter />
      <nav className="cidx-chips -mx-1 mb-4 flex gap-2 overflow-x-auto p-1 sm:flex-wrap" aria-label="Course groups">
        {categories.map((g) => <a key={g.id} href={`#${g.id}`} className={badgeVariants({ variant: 'outline', className: 'min-h-9 shrink-0 bg-card px-3 text-sm font-medium text-foreground no-underline hover:border-primary' })}>{g.name}</a>)}
      </nav>
      {categories.map((g) => (
        <details className={`cidx-group group mb-3 scroll-mt-20 ${cardClasses}`} id={g.id} key={g.id} open={g.name === 'Core languages'}>
          <summary className="flex min-h-12 list-none items-center gap-2 px-4 py-2.5 font-display font-bold wrap-anywhere before:text-primary before:content-['▸'] group-open:before:content-['▾'] [&::-webkit-details-marker]:hidden">{g.name} <span className="num rounded-full bg-muted px-2 text-xs font-semibold text-muted-foreground tabular-nums">{g.courses.length}</span></summary>
          <ul className="cidx m-0 list-none px-4 pb-2">
            {g.courses.map((c) => (
              <li id={c.slug} key={c.slug} data-name={`${c.title} ${g.name}`.toLowerCase()} className="m-0 grid scroll-mt-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 border-t py-2 text-[.9375rem] leading-snug sm:grid-cols-[minmax(0,1fr)_6rem_auto_auto]">
                <span className="cidx-title font-semibold wrap-anywhere">{c.title}</span>
                <span className="num text-right text-sm text-muted-foreground tabular-nums">{c.lessons} lessons</span>
                <a href={`/coddy-finish-date-calculator/?course=${c.slug}`} aria-label={`Finish date for ${c.title}`} className="cidx-date inline-flex min-h-8 items-center justify-self-start text-sm">Finish date</a>
                <span className="inline-flex min-h-8 items-center justify-self-end text-sm">
                  <AffiliateLink product="coddy" placement="course-index" href={c.path}>Open <span className="sr-only">{c.title} </span>on Coddy</AffiliateLink>
                </span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
