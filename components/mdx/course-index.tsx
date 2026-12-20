import { categories } from '../../lib/courses';
import { AffiliateLink } from './affiliate-link';
import { CourseFilter } from './course-filter';

/** Every course by category. Complete without JavaScript; the filter island only hides rows. */
export function CourseIndex() {
  return (
    <div className="cidx-wrap">
      <CourseFilter />
      <nav className="cidx-chips" aria-label="Course groups">
        {categories.map((g) => <a key={g.id} href={`#${g.id}`}>{g.name}</a>)}
      </nav>
      {categories.map((g) => (
        <details className="cidx-group" id={g.id} key={g.id} open={g.name === 'Core languages'}>
          <summary>{g.name} <span className="num">{g.courses.length}</span></summary>
          <ul className="cidx">
            {g.courses.map((c) => (
              <li id={c.slug} key={c.slug} data-name={`${c.title} ${g.name}`.toLowerCase()}>
                <span className="cidx-title">{c.title}</span>
                <span className="num">{c.lessons} lessons</span>
                <a href={`/coddy-finish-date-calculator/?course=${c.slug}`} aria-label={`Finish date for ${c.title}`}>Finish date</a>
                <AffiliateLink product="coddy" placement="course-index" href={c.path}>Open {c.title} on Coddy</AffiliateLink>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
