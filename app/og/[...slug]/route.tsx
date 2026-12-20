import { readFileSync } from 'node:fs';
import { ImageResponse } from 'next/og';
import { site } from '@/data/site';
import { allPages, frontmatter, slugOf } from '@/lib/pages';
import { source } from '@/lib/source';

export const dynamic = 'force-static';
export const dynamicParams = false;

// One share card per page, from frontmatter only. No dates, so a card never goes stale.
export const generateStaticParams = () => allPages().map((page) => ({ slug: [`${slugOf(page) || 'index'}.png`] }));

// Satori reads ttf/otf/woff but not woff2, so this is the same typeface as the site's, from @fontsource.
const font = readFileSync('node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff');

export async function GET(_: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const name = (await params).slug[0].replace(/\.png$/, '');
  const page = source.getPage(name === 'index' ? [] : [name]);
  if (!page) return new Response('Not found', { status: 404 });
  const fm = frontmatter(page);
  const size = fm.title.length > 60 ? 62 : 76;
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: '#F4F5F2', color: '#1B1F23', fontFamily: 'Space Grotesk' }}>
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 36 }}>
          <span style={{ color: '#2549D6', marginRight: 16 }}>{'{ }'}</span>{site.name}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {fm.ogKicker && <div style={{ display: 'flex', fontSize: 30, color: '#2549D6', textTransform: 'uppercase', letterSpacing: 4, marginBottom: 24 }}>{fm.ogKicker}</div>}
          <div style={{ display: 'flex', fontSize: size, lineHeight: 1.08, letterSpacing: -2 }}>{fm.title}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#4f565d', borderTop: '2px solid #D5D8D3', paddingTop: 24 }}>{site.tagline}</div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: 'Space Grotesk', data: font, weight: 700, style: 'normal' }] },
  );
}
