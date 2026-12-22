import { SPONSORED_REL, goHref } from '../../lib/affiliates.ts';
import { formatDate } from '../../lib/format.ts';
import { listedCourse } from '../../lib/udemy.ts';
import { CtaNote } from '../chrome/disclosure';
import { ctaCard, ctaCardText, ctaNote } from './affiliate-link';

/** A text card for one listed Udemy course; renders nothing if the course is not in data/udemy-courses.json. `placement` is "<page>-udemy-<slot>", reported as Impact Sub ID 2. */
export function UdemyPick({ course, placement, why, limit }: { course: string; placement: string; why: string; limit: string }) {
  const c = listedCourse(course);
  if (!c) return null;
  return (
    <div className={ctaCard}>
      <div className={`${ctaCardText} basis-full`}>
        <p className="font-display text-lg leading-snug font-bold">{c.title}</p>
        <p className="text-sm text-muted-foreground">By {c.instructor}, {c.hours} hours. Rated {c.rating} from {c.ratings.toLocaleString('en-US')} ratings (checked {formatDate(c.checkedAt)}); last updated {c.updated}.</p>
        <p>{why}</p>
        <p>Limit: {limit}</p>
      </div>
      <a className="cta" href={goHref('udemy', placement, new URL(c.url).pathname + new URL(c.url).search)} rel={SPONSORED_REL} data-product="udemy" data-placement={placement}>See {c.short} on Udemy</a>
      <small className={ctaNote} data-nosnippet><CtaNote /></small>
    </div>
  );
}
