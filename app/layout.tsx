import './fonts.css';
import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { preload } from 'react-dom';
import { site } from '@/data/site';
import displayFont from './fonts/plus-jakarta-sans-latin.woff2';
import textFont from './fonts/inter-latin.woff2';

export const metadata: Metadata = {
  metadataBase: new URL(site.origin),
  icons: { icon: { url: '/icon.svg', type: 'image/svg+xml' }, apple: '/assets/apple-touch-icon.png' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f6f9' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f15' },
  ],
};

// Runs before first paint so a returning visitor never sees the wrong theme.
const noFlash = `(function(){try{var t=null;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark'){t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t;document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content=t==='dark'?'#0f0f15':'#f6f6f9'})}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  // The headings and body faces, fetched before the CSS asks for them, so the font swap lands before first paint more often (CLS).
  for (const font of [displayFont, textFont]) preload(font, { as: 'font', type: 'font/woff2', crossOrigin: '' });
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: noFlash }} /></head>
      <body>{children}</body>
    </html>
  );
}
