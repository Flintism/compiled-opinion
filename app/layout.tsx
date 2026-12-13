import './global.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Provider } from '@/components/provider';
import { siteName } from '@/lib/site';

export const metadata: Metadata = {
  title: { default: siteName, template: `%s | ${siteName}` },
  description: 'A Fumadocs test site with a starter guide for editing, previewing, and building the site.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <Provider>{children}</Provider>
      </body>
    </html>
  );
}
