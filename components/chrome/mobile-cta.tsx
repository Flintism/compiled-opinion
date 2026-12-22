'use client';

import { useEffect, useRef, useState } from 'react';

/** Phone bar: shows after the verdict, hides at the footer, stays closed once dismissed. */
export function MobileCta({ href, product, title, text, label }: { href: string; product: string; title: string; text: string; label: string }) {
  const bar = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    try { setDismissed(sessionStorage.getItem('mcta-dismissed') === '1'); } catch { /* storage blocked */ }
  }, []);
  useEffect(() => {
    const paint = () => {
      const footer = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity;
      bar.current!.hidden = dismissed || !(window.scrollY > 620 && footer > window.innerHeight - 24);
    };
    paint();
    window.addEventListener('scroll', paint, { passive: true });
    window.addEventListener('resize', paint);
    return () => { window.removeEventListener('scroll', paint); window.removeEventListener('resize', paint); };
  }, [dismissed]);
  return (
    <div className="mobilecta" ref={bar} hidden>
      <p className="mc-copy"><strong>{title}</strong><span className="max-[429px]:hidden!">{text}</span></p>
      <a className="cta" href={href} rel="sponsored nofollow noopener" data-product={product} data-placement="mobile-bar">{label}</a>
      <button type="button" className="mc-close" aria-label="Dismiss this bar" onClick={() => {
        setDismissed(true);
        try { sessionStorage.setItem('mcta-dismissed', '1'); } catch { /* storage blocked */ }
      }}>✕</button>
    </div>
  );
}
