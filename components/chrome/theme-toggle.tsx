'use client';

import { useEffect, useState } from 'react';
// Button classes are the precomputed output of the ui/button variants, so the class-merge engine stays out of client JS.

export function ThemeToggle() {
  const [theme, setTheme] = useState<string>();
  useEffect(() => setTheme(document.documentElement.dataset.theme), []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* storage blocked */ }
    // The static theme-color pair follows the OS, so a manual choice overrides both.
    document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = next === 'dark' ? '#0f0f15' : '#f6f6f9'; });
    setTheme(next);
  };
  return (
    <button type="button" className={"inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border border-transparent text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 hover:bg-muted themetoggle size-11 text-muted-foreground hover:text-foreground"} aria-label={theme === 'dark' ? 'Switch to light mode' : theme ? 'Switch to dark mode' : 'Switch colour theme'} onClick={toggle}>
      <svg className="icon-moon size-5 [[data-theme=dark]_&]:hidden" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      <svg className="icon-sun hidden size-5 [[data-theme=dark]_&]:block" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    </button>
  );
}
