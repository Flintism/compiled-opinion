import Link from 'next/link';
import { siteName } from '@/lib/site';

export default function Home() {
  return (
    <div className="mx-auto w-full max-w-4xl px-6 py-20 sm:py-28">
      <h1 className="text-balance text-5xl font-semibold tracking-tight sm:text-7xl">{siteName}</h1>
      <p className="mt-6 max-w-md text-lg leading-relaxed text-fd-muted-foreground">
        A Fumadocs test site. Use the starter guide to edit your first page, preview it locally, and build a static copy.
      </p>
      <Link
        href="/docs/"
        className="mt-8 inline-flex min-h-11 items-center rounded-md bg-fd-primary px-5 text-sm font-semibold text-fd-primary-foreground hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fd-ring"
      >
        Read the starter guide
      </Link>
    </div>
  );
}
