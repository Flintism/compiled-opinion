import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { source } from '@/lib/source';
import { DocsHomeLink } from '@/components/brand';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout tree={source.getPageTree()} slots={{ navTitle: DocsHomeLink }}>
      {children}
    </DocsLayout>
  );
}
