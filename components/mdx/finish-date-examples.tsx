import { courseBySlug } from '../../lib/courses';
import { estimate, fmt, noon } from '../../lib/finish-date';
import { Table } from './blocks';

const START = noon(new Date(2026, 11, 20)); // fixed, so the HTML is the same on every build
const PICKS = ['python', 'javascript', 'html'];

/** The calculator's answer for three popular courses, as plain text for crawlers and readers without JavaScript. */
export function FinishDateExamples() {
  return (
    <Table caption="If you started on 20 Dec 2026, studying 5 days a week and doing 8 lessons a sitting">
      <thead><tr><th>Course</th><th>Lesson pages</th><th>Finish on Free</th><th>Finish on Plus</th></tr></thead>
      <tbody>
        {PICKS.map((slug) => {
            const c = courseBySlug(slug)!;
            const r = estimate(c.lessons, 5, 8, START);
            return <tr key={slug}><td>{c.title}</td><td>{c.lessons}</td><td>{fmt(r.freeEnd)}</td><td>{fmt(r.plusEnd)}</td></tr>;
          })}
      </tbody>
    </Table>
  );
}
