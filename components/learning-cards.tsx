import Link from 'next/link';
import { source } from '@/lib/source';

const originals = 'https://flintism.github.io/compiled-opinion/';

const cards = [
  { slug: 'how-to-learn-coding-online' },
  { slug: 'best-free-python-apps', archive: ['Best free apps to learn Python', 'Compare free plans and where they stop'] },
  { slug: 'how-long-to-learn-python' },
  { slug: 'are-coding-certificates-worth-it' },
  { slug: 'duolingo-for-coding', archive: ['Duolingo for coding', 'How apps use short lessons and streaks'] },
  { slug: 'learn-to-code-with-ai', archive: ['Learn to code with AI', 'When a hint helps more than an answer'] },
  { slug: 'coddy-courses', archive: ['Coddy course directory', 'Browse the original course index'] },
] as const;

export function LearningCards() {
  return (
    <>
      <p>Links marked “Original site” open older articles outside this preview.</p>
      <ul className="home-link-grid learning-cards not-prose">
        {cards.map((card) => {
          if ('archive' in card) {
            const [title, detail] = card.archive;
            return <li key={card.slug}><a href={`${originals}${card.slug}.html`}><strong>{title}</strong><span>{detail}</span><small>Original site</small></a></li>;
          }

          const page = source.getPage([card.slug]);
          if (!page) throw new Error(`Missing learning guide: ${card.slug}`);
          return <li key={card.slug}><Link href={page.url}><strong>{page.data.title}</strong><span>{page.data.description}</span></Link></li>;
        })}
      </ul>
    </>
  );
}
