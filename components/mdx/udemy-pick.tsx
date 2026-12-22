import { formatDate } from '../../lib/format.ts';
import { listedCourse } from '../../lib/udemy.ts';
import { CtaNote } from '../chrome/disclosure';
import { AffiliateLink, ctaCard, ctaCardText, ctaNote } from './affiliate-link';

/** A text card for one listed Udemy course; renders nothing if the course is not in data/udemy-courses.json. `placement` is "<page>-udemy-<slot>", reported as Impact Sub ID 2. */
export function UdemyPick({ course, placement, why, limit }: { course: string; placement: string; why: string; limit: string }) {
  const c = listedCourse(course);
  if (!c) return null;
  const u = new URL(c.url);
  return (
    <div className={ctaCard}>
      <div className={`${ctaCardText} basis-full`}>
        <p className="font-display text-lg leading-snug font-bold">{c.title}</p>
        <p className="text-sm text-muted-foreground">By {c.instructor}, {c.hours} hours. Rated {c.rating} from {c.ratings.toLocaleString('en-US')} ratings (checked {formatDate(c.checkedAt)}); last updated {c.updated}.</p>
        <p>{why}</p>
        <p>Limit: {limit}</p>
      </div>
      <AffiliateLink className="cta" product="udemy" placement={placement} href={u.pathname + u.search}>See {c.short} on Udemy</AffiliateLink>
      <small className={ctaNote} data-nosnippet><CtaNote /></small>
    </div>
  );
}
