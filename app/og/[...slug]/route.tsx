import { readFileSync } from 'node:fs';
import { ImageResponse } from 'next/og';
import { site } from '@/data/site';
import { allPages, frontmatter, slugOf } from '@/lib/pages';
import { source } from '@/lib/source';

export const dynamic = 'force-static';
export const dynamicParams = false;

// One share card per page, from frontmatter only. No dates, so a card never goes stale.
export const generateStaticParams = () => allPages().map((page) => ({ slug: [`${slugOf(page) || 'index'}.png`] }));

// Satori reads ttf/otf/woff but not woff2, so the share cards load the heading font, Plus Jakarta Sans, from @fontsource.
const font = readFileSync('node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff');

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const name = (await params).slug[0].replace(/\.png$/, '');
  const page = source.getPage(name === 'index' ? [] : [name]);
  if (!page) return new Response('Not found', { status: 404 });
  const fm = frontmatter(page);
  const size = fm.title.length > 60 ? 62 : 76;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: '#f6f6f9', color: '#161724', fontFamily: 'Plus Jakarta Sans' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 36 }}>
          <span style={{ color: '#6938ca', marginRight: 16 }}>{'{ }'}</span>{site.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {fm.ogKicker && <div style={{ display: 'flex', fontSize: 30, color: '#6938ca', textTransform: 'uppercase', letterSpacing: 4, marginBottom: 24 }}>{fm.ogKicker}</div>}
          <div style={{ display: 'flex', fontSize: size, lineHeight: 1.08, letterSpacing: -2, textWrap: 'balance' }}>{fm.title}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#585a69', borderTop: '2px solid #dedfe6', paddingTop: 24 }}>{site.tagline}</div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Plus Jakarta Sans', data: font, weight: 700, style: 'normal' }] },
  );
}
