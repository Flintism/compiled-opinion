'use client';

import type { ComponentProps } from 'react';

// The original homepage is an HTML route handler, not a Next.js page.
// Use a document navigation rather than requesting a Flight prefetch.
export function DocsHomeLink({ href: _href, ...props }: ComponentProps<'a'>) {
  return <a {...props} href={`${process.env.NEXT_PUBLIC_SITE_BASE_PATH || ''}/`}><Brand /></a>;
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
