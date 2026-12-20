import { SPONSORED_REL, goHref } from '../../lib/affiliates.ts';
import { formatDate } from '../../lib/format.ts';
import { listedCourse } from '../../lib/udemy.ts';

/** A text card for one listed Udemy course; renders nothing if the course is not in data/udemy-courses.json. */
export function UdemyPick({ course, why, limit }: { course: string; why: string; limit: string }) {
  const c = listedCourse(course);
  if (!c) return null;
  return (
    <div className="ctacard">
      <div className="ctacard-text">
        <p><strong>{c.title}</strong> by {c.instructor}, {c.hours} hours. Rated {c.rating} from {c.ratings.toLocaleString('en-US')} ratings (checked {formatDate(c.checkedAt)}); last updated {c.updated}.</p>
        <p>{why}</p>
        <p>Limit: {limit}</p>
      </div>
      <a className="cta" href={goHref('udemy', 'udemy-pick', new URL(c.url).pathname + new URL(c.url).search)} rel={SPONSORED_REL} data-product="udemy" data-placement="udemy-pick">See the course on Udemy</a>
    </div>
  );
}
