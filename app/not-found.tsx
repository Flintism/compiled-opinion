import type { Metadata } from 'next';
import { Shell } from '@/components/chrome/shell';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <Shell path="">
      <header className="pagehead"><h1>Page not found</h1></header>
      <p>That page doesn’t exist. Try the <a href="/">home page</a> or search from the header.</p>
    </Shell>
  );
}
