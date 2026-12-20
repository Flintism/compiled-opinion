import type { ComponentProps } from 'react';

/** Static articles use document navigation, not the Fumadocs client router. */
export function ArticleLink({ href, ...props }: ComponentProps<'a'> & { href: `/${string}.html${string}` }) {
  return <a {...props} href={`${process.env.NEXT_PUBLIC_SITE_BASE_PATH || ''}${href}`} />;
}
