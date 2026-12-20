'use client';

import type { ComponentProps } from 'react';

// The homepage is a static HTML route, so link with a plain <a>, not the Next router.
export function DocsHomeLink(props: ComponentProps<'a'>) {
  return <a {...props} href="/"><Brand /></a>;
}

export function Brand() {
  return (
    <span className="brand-lockup">
      <svg aria-hidden="true" viewBox="0 0 32 32" width="29" height="29" fill="none">
        <rect width="32" height="32" rx="4" fill="currentColor" />
        <path d="M13 9h-3v14h3m6-14h3v14h-3m-4-7h2" stroke="var(--color-fd-background)" strokeWidth="1.6" strokeLinecap="square" />
      </svg>
      <span translate="no">Compiled Opinion</span>
    </span>
  );
}
