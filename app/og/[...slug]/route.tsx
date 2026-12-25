import { readFileSync } from 'node:fs';
import { ImageResponse } from 'next/og';
import { site } from '@/data/site';
import { allPages, frontmatter, slugOf, trailOf } from '@/lib/pages';
import { source } from '@/lib/source';

export const dynamic = 'force-static';
export const dynamicParams = false;

// One share card per page, from frontmatter only. No dates, so a card never goes stale.
export const generateStaticParams = () => allPages().map((page) => ({ slug: [`${slugOf(page) || 'index'}.png`] }));

// Satori reads ttf/otf/woff but not woff2, so the share cards load a static woff of the heading font.
const font = readFileSync('app/fonts/archivo-wide-800.woff');

// The section colours of globals.css (--band, light).
const band: Record<string, string> = { index: '#ffd84d', 'how-to-learn-coding-online': '#b5ebc4', reviews: '#cfc4ff', compare: '#ffc2a8', tools: '#aadcff', blog: '#ffc4dd' };

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const name = (await params).slug[0].replace(/\.png$/, '');
  const page = source.getPage(name === 'index' ? [] : [name]);
  if (!page) return new Response('Not found', { status: 404 });
  const fm = frontmatter(page);
  const size = fm.title.length > 60 ? 58 : 70;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: band[trailOf(fm.hub)[0] ?? name] ?? '#e9e6f2', color: '#1b1533', fontFamily: 'Archivo Wide' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 36 }}>
          <span style={{ color: '#4f2bd6', marginRight: 16 }}>{'{ }'}</span>{site.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {fm.ogKicker && <div style={{ display: 'flex', fontSize: 30, color: '#1b1533', marginBottom: 24 }}>{fm.ogKicker}</div>}
          <div style={{ display: 'flex', fontSize: size, lineHeight: 1.08, letterSpacing: -2, textWrap: 'balance' }}>{fm.title}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#1b1533', borderTop: '3px solid #1b1533', paddingTop: 24 }}>{site.tagline}</div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Archivo Wide', data: font, weight: 800, style: 'normal' }] },
  );
}
