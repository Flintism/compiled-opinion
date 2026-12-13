import type { ReactNode } from 'react';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { repository, siteName } from '@/lib/site';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <HomeLayout nav={{ title: siteName }} githubUrl={repository} links={[{ text: 'Docs', url: '/docs/' }]}>
      {children}
    </HomeLayout>
  );
}
