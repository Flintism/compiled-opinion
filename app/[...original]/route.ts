import { originalDocument, originalSource } from '@/lib/original-site';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return originalSource.getPages()
    .filter(({ url }) => url !== '/' && url !== '/404.html')
    .map(({ url }) => ({ original: url.slice(1).split('/') }));
}

export async function GET(_: Request, { params }: { params: Promise<{ original: string[] }> }) {
  return originalDocument(`/${(await params).original.join('/')}`);
}
