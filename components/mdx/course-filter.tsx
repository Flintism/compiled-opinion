'use client';

import { useEffect, useRef, useState } from 'react';

/** Hides rows of the server-rendered course list; nothing else. Without JavaScript the full list stays. */
export function CourseFilter() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [ready, setReady] = useState(false); // the input does nothing without JavaScript, so it appears only after mount
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const wrap = input.current!.closest('.cidx-wrap')!;
    const q = query.trim().toLowerCase();
    let total = 0;
    wrap.querySelectorAll<HTMLElement>('.cidx-group').forEach((group) => {
      let matches = 0;
      group.querySelectorAll<HTMLElement>('li').forEach((li) => {
        li.hidden = !(li.dataset.name ?? '').includes(q);
        if (!li.hidden) matches++;
      });
      group.hidden = matches === 0;
      if (q) (group as HTMLDetailsElement).open = matches > 0;
      group.querySelector('summary .num')!.textContent = String(matches);
      total += matches;
    });
    wrap.querySelector<HTMLElement>('.cidx-chips')!.hidden = !!q;
    setStatus(total === 0 ? 'No courses match. Try a language or part of a course name.' : plural(total));
    setReady(true);
  }, [query]);

  return (
    <>
      <div className="cidx-filter" hidden={!ready}>
        <label htmlFor="cidx-q" className="sr-only">Find a course</label>
        <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        <input id="cidx-q" ref={input} type="text" placeholder="Find a course" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <button type="button" className="cidx-clear" onClick={() => { setQuery(''); input.current!.focus(); }}>Clear</button>}
      </div>
      <p className="cidx-status" role="status">{status}</p>
    </>
  );
}

const plural = (n: number) => `${n} ${n === 1 ? 'course' : 'courses'}`;
