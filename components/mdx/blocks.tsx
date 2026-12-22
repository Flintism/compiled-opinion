import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import coddy from '../../data/coddy.json';
import scrimba from '../../data/scrimba.json';
import { formatDate } from '../../lib/format';
import { cn } from '../../lib/utils';
import { badgeVariants } from '../ui/badge';
import { Card, cardClasses } from '../ui/card';

/** The one-paragraph answer at the top of a page. */
export const Answer = ({ children }: { children: ReactNode }) => <p className="lede">{children}</p>;

export const Verdict = ({ title = 'Short answer', children }: { title?: string; children: ReactNode }) => (
  <Card className="verdict my-6 border-l-4 border-l-primary bg-accent/40 p-6 *:last:mb-0">
    <h2 className="m-0 mb-2 text-xs font-bold uppercase tracking-[.08em] text-primary">{title}</h2>
    {children}
  </Card>
);

export const KeyNums = ({ children }: { children: ReactNode }) => <section className="keynums my-6 grid grid-cols-2 gap-3 [&>.kn-source]:col-span-full [&>.keynum:nth-child(odd):not(:has(~.keynum))]:col-span-full" aria-label="Key numbers">{children}</section>;
export const KeyNum = ({ value, children }: { value: ReactNode; children: ReactNode }) => (
  <Card className="keynum flex min-w-0 flex-col gap-1 p-4 wrap-break-word max-[359px]:p-3">
    <span className="kn-value font-display text-xl leading-tight font-bold max-[359px]:text-base sm:text-2xl">{value}</span>
    <span className="kn-label text-sm leading-snug text-muted-foreground">{children}</span>
  </Card>
);

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
const who_ = 'claim-who block text-xs font-bold uppercase tracking-[.08em] text-muted-foreground';
/** A claim from the product, what was seen, and whether it held up. `children` is the footer line. */
/** `who` names the source of the claim when it isn't Coddy ("Mimo says", "The common advice"). */
export function Claim({ says, where, saw, tone = 'neutral', label, who = 'Coddy says', children }: { says: ReactNode; where: ReactNode; saw: ReactNode; tone?: Tone; label: string; who?: string; children?: ReactNode }) {
  return (
    <article className={cn('claim', cardClasses, 'my-4 overflow-hidden text-[.9375rem] leading-relaxed')}>
      <div className="border-b bg-muted px-5 py-3">
        <p className="claim-says m-0 font-semibold"><span className={who_}>{who}</span> {says}</p>
        <p className="claim-where m-0 mt-1 text-[.8125rem] text-muted-foreground">{where}</p>
      </div>
      <p className="claim-saw m-0 px-5 py-3"><span className={cn(who_, 'text-primary')}>We saw</span> {saw}</p>
      <div className="claim-foot flex flex-wrap items-center gap-x-3 gap-y-2 px-5 pb-4 text-sm text-muted-foreground"><span className={badgeVariants({ variant: tone, className: `vchip vchip-${tone} h-auto whitespace-normal` })}>{label}</span> <div className="min-w-0 basis-full sm:flex-1 sm:basis-40 [&_p]:m-0">{children}</div></div>
    </article>
  );
}

/** "What this page is based on" slip. `updated` is the page's dateModified. */
export const Receipt = ({ rows, updated }: { rows: [string, string][]; updated: string }) => (
  <aside className={cn('slip', cardClasses, 'my-6 p-5 text-sm leading-relaxed')} aria-label="What this page is based on">
    <p className="rc-head m-0 mb-3 flex flex-wrap items-center justify-between gap-2"><span className="rc-title font-display text-base font-bold">The receipt</span><span className={badgeVariants({ variant: 'outline', className: 'stamp-check text-muted-foreground' })}>UPDATED {formatDate(updated).toUpperCase()}</span></p>
    <dl className="m-0 divide-y">{rows.map(([label, text], i) => <div key={i} className="grid gap-x-4 py-2 last:pb-0 sm:grid-cols-[9rem_minmax(0,1fr)]"><dt className="font-semibold text-muted-foreground">{label}</dt><dd className="m-0 wrap-anywhere">{text}</dd></div>)}</dl>
  </aside>
);

type Node = ReactElement<{ children?: ReactNode }>;
const elements = (node: ReactNode) => Children.toArray(node).filter(isValidElement) as Node[];
const textOf = (node: ReactNode): string => Children.toArray(node).map((n) => isValidElement(n) ? textOf((n as Node).props.children) : String(n)).join('');

/** Copies each column heading onto its body cells as data-label, which the stacked phone layout prints. */
function labelCells(children: ReactNode) {
  const [head, ...rest] = elements(children);
  const labels = elements(elements(head?.props.children)[0]?.props.children).map((th) => textOf(th.props.children));
  const row = (tr: Node) => cloneElement(tr, {}, elements(tr.props.children).map((cell, i) => cell.type === 'td' ? cloneElement(cell, { 'data-label': labels[i] } as object) : cell));
  return [head, ...rest.map((body) => cloneElement(body, {}, elements(body.props.children).map(row)))];
}

export const Table = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <div className="tablewrap" tabIndex={0} role="region" aria-label={caption}><table><caption>{caption}</caption>{labelCells(children)}</table></div>
);

const list = 'm-0 list-disc pl-5';
export const ProsCons = ({ pros, cons }: { pros: string[]; cons: string[] }) => (
  <div className="proscons my-6 grid gap-3 sm:grid-cols-2">
    <Card><h3 className="m-0 mb-2 text-good">Pros</h3><ul className={list}>{pros.map((p) => <li key={p}>{p}</li>)}</ul></Card>
    <Card><h3 className="m-0 mb-2 text-bad">Cons</h3><ul className={list}>{cons.map((c) => <li key={c}>{c}</li>)}</ul></Card>
  </div>
);

export const PickIf = ({ name, children }: { name: string; children: ReactNode }) => (
  <Card className="pickif my-6 *:last:mb-0 [&_ul]:mb-0"><h3 className="m-0 mb-2">Pick {name} if</h3>{children}</Card>
);

const data = { coddy, scrimba } as Record<string, { checkedAt: string | null; plans: Record<string, { monthly: number; yearly: number }> }>;

/** A dated price from data/<product>.json, never typed into MDX. */
export function Price({ product = 'coddy', plan, period, checked }: { product?: string; plan: string; period: 'monthly' | 'yearly'; checked?: boolean }) {
  const { checkedAt, plans } = data[product];
  const value = plans[plan]?.[period];
  if (value === undefined || !checkedAt) throw new Error(`No ${period} price for ${product}/${plan}`);
  return (
    <>
      {value === 0 ? '$0' : `$${value.toFixed(2)}`}
      {checked && <small className="price-checked text-[.8em] text-muted-foreground"> (checked {formatDate(checkedAt)})</small>}
    </>
  );
}

/** FAQ items from frontmatter; the same data feeds the FAQPage JSON-LD. `[text](/path/)` renders a link. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/);
  return parts.map((part, i) => i % 3 === 0 ? part : i % 3 === 1 ? <a key={i} href={parts[i + 1]}>{part}</a> : null);
}
export function Faq({ items, variant }: { items: { q: string; a: string }[]; variant: 'cards' | 'plain' }) {
  if (variant === 'plain') return <>{items.map(({ q, a }) => <div key={q}><h3>{q}</h3><p><Inline text={a} /></p></div>)}</>;
  return (
    <Card className="faqcard my-4 divide-y px-5 py-1">
      {items.map(({ q, a }) => (
        <details className="faqitem" key={q}>
          <summary>{q}</summary>
          <p className="m-0 pb-4 text-muted-foreground"><Inline text={a} /></p>
        </details>
      ))}
    </Card>
  );
}
