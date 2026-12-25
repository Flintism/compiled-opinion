'use client';

import { useEffect, useRef } from 'react';

export type TocItem = { title: string; id: string };

/** "On this page": open on wide screens, and the section being read is highlighted. */
export function Toc({ items }: { items: TocItem[] }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = box.current!;
    const wide = window.matchMedia('(min-width:68.75em)');
    const sync = () => { if (wide.matches) el.open = true; };
    sync();
    wide.addEventListener('change', sync);
    const links = [...el.querySelectorAll<HTMLAnchorElement>('a')];
    // The current section is the last heading above the reading line; recomputed on scroll so jumps never leave it stale.
    const mark = () => {
      const current = items.findLast(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 120)?.id ?? items[0]?.id;
      links.forEach((a) => {
        const on = a.hash.slice(1) === current;
        a.classList.toggle('is-current', on);
        if (on) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    mark();
    window.addEventListener('scroll', mark, { passive: true });
    return () => { wide.removeEventListener('change', sync); window.removeEventListener('scroll', mark); };
  }, [items]);
  return (
    <details className="tocbox" ref={box}>
      <summary>On this page</summary>
      <ol>{items.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ol>
    </details>
  );
}
