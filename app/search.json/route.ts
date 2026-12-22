import { createSearchAPI } from 'fumadocs-core/search/server';
import { allPages, frontmatter, slugOf } from '@/lib/pages';

export const dynamic = 'force-static';
export const revalidate = false;

// Indexable pages only. URLs end in "/" like the site's (no redirect hop). `short` is the label the dialog shows above a heading hit,
// and it leads the description record so a page is found by its own label ("Coddy courses") even when its title words differ.
export const { staticGET: GET } = createSearchAPI('advanced', {
  indexes: () => Promise.all(allPages().filter((page) => !frontmatter(page).noindex).map(async (page) => {
    const fm = frontmatter(page);
    const url = slugOf(page) ? `/${slugOf(page)}/` : '/';
    return { id: url, url, title: fm.title, description: `${fm.short}: ${fm.description}`, breadcrumbs: [fm.short], structuredData: (await page.data.load()).structuredData };
  })),
});
