import { z } from 'zod';

const product = z.enum(['coddy', 'scrimba', 'udemy']);
// Unquoted YAML dates arrive as Date objects.
const date = z.preprocess((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v), z.string().regex(/^\d{4}-\d\d-\d\d$/, 'use YYYY-MM-DD'));
const words = (s: string) => new Set(s.toLowerCase().match(/[a-z0-9]{4,}/g));

export const pageSchema = z.strictObject({
  type: z.enum(['home', 'guide', 'review', 'comparison', 'alternatives', 'tool', 'hub', 'legal', 'post']),
  title: z.string().min(1),
  seoTitle: z.string().max(60),
  /** Breadcrumb and card label; falls back to title. */
  short: z.string().min(1).max(32),
  description: z.string().min(120).max(160),
  datePublished: date,
  dateModified: date,
  changelog: z.array(z.strictObject({ date, text: z.string() })).min(1).optional(),
  authors: z.array(z.enum(['yassine', 'saad'])).min(1),
  hub: z.string().optional(),
  related: z.array(z.strictObject({ slug: z.string(), why: z.string() })).length(3).optional(),
  products: z.array(product).optional(),
  primaryProduct: product.optional(),
  /** Alternatives pages: the options compared, in page order; `anchor` is the section id that covers each. Feeds the ItemList. */
  options: z.array(z.strictObject({ name: z.string(), anchor: z.string() })).min(2).optional(),
  faq: z.array(z.strictObject({ q: z.string(), a: z.string() })).min(3).max(6).optional(),
  ogKicker: z.string().optional(),
  noindex: z.boolean().optional(),
  /** Only on a blog post a company paid for: its name. Unpaid posts, affiliate links or not, leave it out. */
  sponsor: z.string().min(1).optional(),
}).superRefine((page, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (![...words(page.seoTitle)].some((w) => words(page.title).has(w))) issue('seoTitle must share a word with title');
  if (page.changelog && page.changelog[0].date !== page.dateModified) issue('dateModified must equal changelog[0].date');
  if (page.changelog?.some(({ date }, i, all) => i && date > all[i - 1].date)) issue('changelog must be newest first');
  if ((page.type === 'post') !== (page.hub === 'blog')) issue('posts, and only posts, have hub: blog');
  // Every list, search result and share card shows one of these three, so the label travels with the link.
  if (page.sponsor && (page.type !== 'post' || ![page.title, page.seoTitle, page.short].every((s) => s?.startsWith('Ad: ')))) issue('a sponsored page must be a post, with title, seoTitle and short starting "Ad: "');
  if (!page.sponsor && page.title.startsWith('Ad: ')) issue('"Ad: " is for posts with a sponsor');
  if (page.primaryProduct && !page.products?.includes(page.primaryProduct)) issue('primaryProduct must be listed in products');
});

export type PageFrontmatter = z.infer<typeof pageSchema>;
