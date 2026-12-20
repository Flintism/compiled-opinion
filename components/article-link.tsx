import type { ComponentProps } from 'react';

// Plain <a>: these pages are static HTML, not Next routes.
export function ArticleLink(props: ComponentProps<'a'> & { href: `/${string}.html${string}` }) {
  return <a {...props} />;
}
