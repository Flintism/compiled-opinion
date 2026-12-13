import { originalDocument } from '@/lib/original-site';

export const dynamic = 'force-static';

export function GET() {
  return originalDocument('/');
}
