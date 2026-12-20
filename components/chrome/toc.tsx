'use client';

import { useEffect, useRef } from 'react';

export type TocItem = { title: string; id: string };

/** "On this page": open on wide screens, and the section being read is highlighted. */
export function Toc({ items }: { items: TocItem[] }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = box.current!;
    const wide = window.matchMedia('(min-width:1400px)');
    const sync = () => { if (wide.matches) el.open = true; };
    sync();
    wide.addEventListener('change', sync);
    const links = [...el.querySelectorAll<HTMLAnchorElement>('a')];
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a.hash.slice(1) === entry.target.id));
      }
    }, { rootMargin: '0px 0px -70% 0px' });
    items.forEach(({ id }) => { const h = document.getElementById(id); if (h) io.observe(h); });
    return () => { wide.removeEventListener('change', sync); io.disconnect(); };
  }, [items]);
  return (
    <details className="tocbox" ref={box}>
      <summary>On this page</summary>
      <ol>{items.map(({ id, title }) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ol>
    </details>
  );
}
