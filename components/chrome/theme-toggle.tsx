'use client';

import { useEffect, useState } from 'react';

export function ThemeToggle() {
  const [theme, setTheme] = useState<string>();
  useEffect(() => setTheme(document.documentElement.dataset.theme), []);
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    const apply = () => {
      root.dataset.theme = next;
      // The static theme-color pair follows the OS, so a manual choice overrides both.
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => { m.content = next === 'dark' ? '#14111f' : '#ffffff'; });
      setTheme(next);
    };
    try { localStorage.setItem('theme', next); } catch { /* storage blocked */ }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    root.classList.add('theming'); // the new theme wipes out from the button instead of the page crossfade
    document.startViewTransition(apply).finished.finally(() => root.classList.remove('theming'));
  };
  return (
    <button type="button" className="iconbtn themetoggle" aria-label={theme === 'dark' ? 'Switch to light mode' : theme ? 'Switch to dark mode' : 'Switch colour theme'} onClick={toggle}>
      <svg className="icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
      <svg className="icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
    </button>
  );
}
