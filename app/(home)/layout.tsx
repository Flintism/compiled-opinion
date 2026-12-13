import type { ReactNode } from 'react';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { Brand } from '@/components/brand';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip-link" href="#nd-main">Skip to content</a>
      <HomeLayout nav={{ title: <Brand /> }} links={[{ text: 'Coddy guides', url: '/docs/' }]}>
        {children}
      </HomeLayout>
    </>
  );
}
