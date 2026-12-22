'use client';

import { useEffect, useRef, useState } from 'react';
import { plural } from '../../lib/finish-date';
// Button classes are the precomputed output of the ui/button variants, so the class-merge engine stays out of client JS.

/** Hides rows of the server-rendered course list; nothing else. Without JavaScript the full list stays. */
export function CourseFilter() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [ready, setReady] = useState(false); // the input does nothing without JavaScript, so it appears only after mount
  const input = useRef<HTMLInputElement>(null);
  const searching = useRef(false);

  // A group chip (or a shared #group link) opens its closed group, not just scrolls to it.
  useEffect(() => {
    const openTarget = () => { const el = document.getElementById(location.hash.slice(1)); if (el instanceof HTMLDetailsElement) el.open = true; };
    openTarget();
    window.addEventListener('hashchange', openTarget);
    return () => window.removeEventListener('hashchange', openTarget);
  }, []);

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
      const details = group as HTMLDetailsElement;
      // Snapshot which groups were open when a search starts, and put them back when it is cleared.
      if (q && !searching.current) details.dataset.wasOpen = details.open ? '1' : '';
      if (q) details.open = matches > 0;
      else if (searching.current) details.open = details.dataset.wasOpen === '1';
      group.querySelector('summary .num')!.textContent = String(matches);
      total += matches;
    });
    wrap.querySelector<HTMLElement>('.cidx-chips')!.hidden = !!q;
    searching.current = !!q;
    setStatus(total === 0 ? 'No courses match. Try a language or part of a course name.' : plural(total, 'course'));
    setReady(true);
  }, [query]);

  return (
    <>
      <div className="cidx-filter relative my-4" hidden={!ready}>
        <label htmlFor="cidx-q" className="sr-only">Find a course</label>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 fill-none stroke-muted-foreground stroke-2 [stroke-linecap:round]"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
        <input id="cidx-q" ref={input} type="text" className="h-11 w-full min-w-0 rounded-lg border border-input bg-card pr-20 pl-10 text-base placeholder:text-muted-foreground" placeholder="Find a course" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <button type="button" className={"inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border border-transparent text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 hover:bg-muted min-h-9 px-3 cidx-clear absolute top-1 right-1 text-primary"} onClick={() => { setQuery(''); input.current!.focus(); }}>Clear</button>}
      </div>
      <p className="cidx-status min-h-[1.4em] text-sm text-muted-foreground" role="status">{status}</p>
    </>
  );
}
