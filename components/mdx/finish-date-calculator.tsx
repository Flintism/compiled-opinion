'use client';

import { useEffect, useState } from 'react';
// Button classes are the precomputed output of the ui/button variants, so the class-merge engine stays out of client JS.
import { cardClasses } from '@/components/ui/card-classes';
import coddy from '../../data/coddy.json';
import { categories, courseBySlug, crawlDate } from '../../lib/courses';
import { WEEKDAYS, daysFor, estimate, fmt, noon, plural, whole } from '../../lib/finish-date';
import { formatDate } from '../../lib/format';
import { AffiliateLink } from './affiliate-link';

const PLUS = coddy.plans.plus.monthly;
const FIELD = 'calc-field flex min-w-0 flex-col justify-between gap-1 text-sm font-semibold';
const OUTPUT = 'font-bold text-primary';
const RANGE = 'h-11 w-full min-w-0 cursor-pointer accent-primary';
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
  // label and date share a line, so both tracks get the full width and stay comparable
  const bar = (label: string, span: number, end: Date, cls: string, fill: string) => (
    <div className={`cbar ${cls} flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm`}>
      <span className="cbar-label font-semibold">{label}</span>
      <span className="cbar-track order-last h-2.5 basis-full overflow-hidden rounded-full bg-muted"><span className={`cbar-fill block h-full rounded-full transition-[width] ${fill}`} style={{ width: `${Math.max(4, (span / max) * 100)}%` }} /></span>
      <span className="cbar-value tabular-nums">{fmt(end)} <small className="ml-1 text-xs text-muted-foreground">{plural(span, 'day')}</small></span>
    </div>
  );

  return (
    <section className={`calc ${cardClasses} my-6 p-4 sm:p-6`} aria-label="Finish-date calculator">
      <div className="calc-inputs grid gap-4 sm:grid-cols-2">
        <label className={`${FIELD} sm:col-span-2`}><span>Course</span>
          <span className="relative block after:pointer-events-none after:absolute after:top-1/2 after:right-3.5 after:-translate-y-1/2 after:text-muted-foreground after:content-['▾']"><select id="calc-course" className="h-11 w-full min-w-0 appearance-none truncate rounded-lg border border-input bg-card pr-9 pl-3 text-base font-normal text-foreground" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {groups.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {g.courses.map((c) => <option key={c.slug} value={c.slug}>{c.title} ({c.lessons} lessons)</option>)}
              </optgroup>
            ))}
          </select></span></label>
        <label className={FIELD}><span>How often you study: <output className={OUTPUT}>{plural(perWeek, 'day')} a week</output></span>
          <input id="calc-days" className={RANGE} type="range" min={1} max={7} step={1} value={perWeek} onChange={(e) => setPerWeek(+e.target.value)} /></label>
        <label className={FIELD}><span>Lessons you’d do in one sitting if nothing stopped you: <output className={OUTPUT}>{plural(pace, 'lesson')} a sitting</output></span>
          <input id="calc-pace" className={RANGE} type="range" min={1} max={30} step={1} value={pace} onChange={(e) => setPace(+e.target.value)} /></label>
      </div>
      <div className="calc-result mt-4 flex min-h-96 flex-col gap-3 border-t sm:min-h-80 pt-4 text-[.9375rem] leading-relaxed [&_p]:m-0" aria-live="polite">
        {r ? (
          <>
            <p className="calc-course"><strong>{course.title}</strong>: {plural(course.lessons, 'lesson page')} in our {formatDate(crawlDate)} catalogue count.</p>
            <div className="cbars grid gap-3" role="img" aria-label={`Free plan finishes ${fmt(r.freeEnd)}; Plus finishes ${fmt(r.plusEnd)}`}>
              {bar('Free plan', r.freeSpan, r.freeEnd, 'is-free', 'bg-muted-foreground')}
              {bar('Plus', r.plusSpan, r.plusEnd, 'is-plus', 'bg-primary')}
            </div>
            <p className="calc-verdict rounded-lg bg-accent p-3.5">
              {r.saved <= 0
                ? <strong>Free and Plus both take {plural(r.freeStudy, 'sitting')} in this estimate.</strong>
                : <><strong>Plus could finish {plural(r.saved, 'day')} sooner in this model.</strong> Rough Plus cost: US${cost}, using {plural(r.months, 'month')} at the US web price checked on {formatDate(coddy.checkedAt)}. Check your actual price and renewal date before paying.</>}
            </p>
            <p className="text-sm text-muted-foreground">Assumed study days: {perWeek === 7 ? 'every day' : daysFor(perWeek).map((d) => WEEKDAYS[d]).join(', ')}. The estimate treats every lesson page as one energy and caps each Free sitting at six, the most energy our free account held on 19 Nov 2026. Coddy spends energy on passed challenges and finished quizzes, so this overstates use on reading-only pages. Actual use varies.</p>
            <p className="calc-go text-sm [&_a]:inline-block [&_a]:py-1 [&_a]:font-semibold"><AffiliateLink product="coddy" placement="calculator" href={course.path}>Open {course.title} on Coddy</AffiliateLink> (free, with a daily energy limit)</p>
          </>
        ) : <p className="calc-wait text-muted-foreground">Working out your dates…</p>}
      </div>
      <p className="calc-actions mt-4 mb-0">
        <button type="button" className={"inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-input bg-card text-foreground hover:bg-muted min-h-11 px-4"} disabled={!r} onClick={() => navigator.clipboard.writeText(location.href).then(
          () => { setCopy('Link copied'); setTimeout(() => setCopy('Copy a link to this result'), 1800); },
          () => setCopy('Copy the address bar instead'))}>{copy}</button>
      </p>
    </section>
  );
}
