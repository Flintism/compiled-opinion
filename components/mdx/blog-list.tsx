import { formatDate } from '../../lib/format';
import { allPages, frontmatter, slugOf } from '../../lib/pages';

/** Every post, newest first. A post with a `sponsor` is labelled here too, before the reader clicks. */
export const BlogList = () => (
  <div className="rows">
    {allPages().filter((p) => frontmatter(p).type === 'post' && !frontmatter(p).noindex)
      .map((p) => ({ slug: slugOf(p), ...frontmatter(p) }))
      .sort((a, b) => b.datePublished.localeCompare(a.datePublished) || a.title.localeCompare(b.title))
      .map(({ slug, title, description, datePublished, sponsor }) => (
        <a key={slug} href={`/${slug}/`}>
          <span className="g-title">{title}</span>
          <span className="g-meta">{sponsor && <strong>Paid advertisement · </strong>}<time dateTime={datePublished}>{formatDate(datePublished)}</time>. {description}</span>
        </a>
      ))}
  </div>
);
