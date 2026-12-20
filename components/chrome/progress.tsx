'use client';

import { useEffect, useRef } from 'react';

export function Progress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const paint = () => {
      const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      bar.current!.style.transform = `scaleX(${total > 0 ? Math.min(1, window.scrollY / total) : 0})`;
    };
    paint();
    window.addEventListener('scroll', paint, { passive: true });
    return () => window.removeEventListener('scroll', paint);
  }, []);
  return <div className="progress" aria-hidden="true" ref={bar} />;
}
