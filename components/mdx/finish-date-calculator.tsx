'use client';

import { useEffect, useState } from 'react';
import coddy from '../../data/coddy.json';
import { categories, courseBySlug } from '../../lib/courses';
import { WEEKDAYS, daysFor, estimate, fmt, noon, plural, whole } from '../../lib/finish-date';
import { formatDate } from '../../lib/format';
import { AffiliateLink } from './affiliate-link';

const PLUS = coddy.plans.plus.monthly;
const groups = [...categories].sort((a, b) => a.name.localeCompare(b.name));

export function FinishDateCalculator() {
  const [slug, setSlug] = useState('python');
  const [perWeek, setPerWeek] = useState(5);
  const [pace, setPace] = useState(8);
  const [today, setToday] = useState<Date | null>(null); // dates exist only after mount, so the server HTML never disagrees
  const [copy, setCopy] = useState('Copy a link to this result');

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const want = q.get('course');
    if (want && courseBySlug(want)) setSlug(want);
    if (q.has('days')) setPerWeek(whole(q.get('days'), 1, 7, 5));
    if (q.has('pace')) setPace(whole(q.get('pace'), 1, 30, 8));
    setToday(noon(new Date()));
  }, []);
  useEffect(() => {
    if (today) history.replaceState(null, '', `?${new URLSearchParams({ course: slug, days: String(perWeek), pace: String(pace) })}`);
  }, [today, slug, perWeek, pace]);

  const course = courseBySlug(slug)!;
  const r = today && estimate(course.lessons, perWeek, pace, today);
  const cost = r && (r.months * PLUS).toFixed(2);
  const max = r ? Math.max(r.freeSpan, r.plusSpan) : 1;
  const bar = (label: string, span: number, end: Date, cls: string) => (
    <div className={`cbar ${cls}`}>
      <span className="cbar-label">{label}</span>
      <span className="cbar-track"><span className="cbar-fill" style={{ width: `${Math.max(4, (span / max) * 100)}%` }} /></span>
      <span className="cbar-value">{fmt(end)} <small>{plural(span, 'day')}</small></span>
    </div>
  );

  return (
    <section className="calc" aria-label="Finish-date calculator">
      <div className="calc-inputs">
        <label className="calc-field"><span>Course</span>
          <select id="calc-course" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {groups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.courses.map((c) => <option key={c.slug} value={c.slug}>{c.title} ({c.lessons} lessons)</option>)}
              </optgroup>
            ))}
          </select></label>
        <label className="calc-field"><span>How often you study: <output>{plural(perWeek, 'day')} a week</output></span>
          <input id="calc-days" type="range" min={1} max={7} step={1} value={perWeek} onChange={(e) => setPerWeek(+e.target.value)} /></label>
        <label className="calc-field"><span>Lessons you’d do in one sitting if nothing stopped you: <output>{plural(pace, 'lesson')} a sitting</output></span>
          <input id="calc-pace" type="range" min={1} max={30} step={1} value={pace} onChange={(e) => setPace(+e.target.value)} /></label>
      </div>
      <div className="calc-result" aria-live="polite">
        {r ? (
          <>
            <p className="calc-course"><strong>{course.title}</strong>: {plural(course.lessons, 'lesson page')} in our 18 Nov 2026 catalogue count.</p>
            <p>Assumed study days: {perWeek === 7 ? 'every day' : daysFor(perWeek).map((d) => WEEKDAYS[d]).join(', ')}. The estimate treats every lesson page as one energy and caps each Free sitting at six, the most energy our free account held on 19 Nov 2026. Coddy spends energy on passed challenges and finished quizzes, so this overstates use on reading-only pages. Actual use varies.</p>
            <div className="cbars" role="img" aria-label={`Free plan finishes ${fmt(r.freeEnd)}; Plus finishes ${fmt(r.plusEnd)}`}>
              {bar('Free plan', r.freeSpan, r.freeEnd, 'is-free')}
              {bar('Plus', r.plusSpan, r.plusEnd, 'is-plus')}
            </div>
            <p className="calc-verdict">
              {r.saved <= 0
                ? <strong>Free and Plus both take {plural(r.freeStudy, 'sitting')} in this estimate.</strong>
                : <><strong>Plus could finish {plural(r.saved, 'day')} sooner in this model.</strong> Rough Plus cost: US${cost}, using {plural(r.months, 'month')} at the US web price checked on {formatDate(coddy.checkedAt)}. Check your actual price and renewal date before paying.</>}
            </p>
            <p className="calc-go"><AffiliateLink product="coddy" placement="calculator" href={course.path}>Open {course.title} on Coddy</AffiliateLink> (free, with a daily energy limit)</p>
          </>
        ) : <p className="calc-wait">Working out your dates…</p>}
      </div>
      <p className="calc-actions">
        <button type="button" className="cta cta-ghost" disabled={!r} onClick={() => navigator.clipboard.writeText(location.href).then(
          () => { setCopy('Link copied'); setTimeout(() => setCopy('Copy a link to this result'), 1800); },
          () => setCopy('Copy the address bar instead'))}>{copy}</button>
      </p>
    </section>
  );
}
