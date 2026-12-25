import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import coddy from '../../data/coddy.json';
import scrimba from '../../data/scrimba.json';
import { formatDate } from '../../lib/format';
import { badgeVariants } from '../ui/badge';

/** The one-paragraph answer at the top of a page. */
export const Answer = ({ children }: { children: ReactNode }) => <p className="lede">{children}</p>;

export const Verdict = ({ children }: { children: ReactNode }) => <div className="lede verdict">{children}</div>;

export const KeyNums = ({ children }: { children: ReactNode }) => <section className="keynums" aria-label="Key numbers">{children}</section>;
export const KeyNum = ({ value, children }: { value: ReactNode; children: ReactNode }) => (
  <div className="keynum"><span className="kn-value">{value}</span><span className="kn-label">{children}</span></div>
);

/** Head-to-head tile: two names, and the reader it suits. */
export const Versus = ({ href, a, b, children }: { href: string; a: string; b: string; children: ReactNode }) => (
  <a className="versus" href={href}><span className="g-title"><span>{a}</span> <small>or</small> <span>{b}</span></span><span className="g-meta">{children}</span></a>
);

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
/** A claim from the product, what was seen, and whether it held up. `who` names the source when it isn't Coddy ("Mimo says", "The common advice"); `children` is the footer line. */
export function Claim({ says, where, saw, tone = 'neutral', label, who = 'Coddy says', children }: { says: ReactNode; where: ReactNode; saw: ReactNode; tone?: Tone; label: string; who?: string; children?: ReactNode }) {
  return (
    <article className="claim">
      <div>
        <p className="claim-says"><span className="claim-who">{who}</span> {says}</p>
        <p className="claim-where">{where}</p>
      </div>
      <p className="claim-saw"><span className="claim-who">We saw</span> {saw}</p>
      <div className="claim-foot"><span className={badgeVariants({ variant: tone, className: 'vchip whitespace-normal' })}>{label}</span> {children && <div>{children}</div>}</div>
    </article>
  );
}

/** "What this page is based on" slip. `updated` is the page's dateModified. */
export const Receipt = ({ rows, updated }: { rows: [string, string][]; updated: string }) => (
  <aside className="slip" aria-label="What this page is based on">
    <p className="rc-head"><span className="rc-title">The receipt</span> <span>Updated {formatDate(updated)}</span></p>
    <dl>{rows.map(([label, text], i) => <div key={i}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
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

export const ProsCons = ({ pros, cons }: { pros: string[]; cons: string[] }) => (
  <div className="proscons">
    <div><h3>Pros</h3><ul>{pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
    <div><h3>Cons</h3><ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul></div>
  </div>
);

export const PickIf = ({ name, children }: { name: string; children: ReactNode }) => <div className="pickif"><h3>Pick {name} if</h3>{children}</div>;

const data = { coddy, scrimba } as Record<string, { checkedAt: string | null; plans: Record<string, { monthly: number; yearly: number; yearlyPerMonth?: number }> }>;

/** A dated price from data/<product>.json, never typed into MDX. */
export function Price({ product = 'coddy', plan, period }: { product?: string; plan: string; period: 'monthly' | 'yearly' | 'yearlyPerMonth' }) {
  const { checkedAt, plans } = data[product];
  const value = plans[plan]?.[period];
  if (value === undefined || !checkedAt) throw new Error(`No ${period} price for ${product}/${plan}`);
  return value === 0 ? '$0' : `$${value.toFixed(2)}`;
}

/** FAQ items from frontmatter; the same data feeds the FAQPage JSON-LD. `[text](/path/)` renders a link. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/\[([^\]]+)\]\(([^)]+)\)/);
  return parts.map((part, i) => i % 3 === 0 ? part : i % 3 === 1 ? <a key={i} href={parts[i + 1]}>{part}</a> : null);
}
export const Faq = ({ items }: { items: { q: string; a: string }[] }) => (
  <div className="faq">
    {items.map(({ q, a }) => <details className="faqitem" key={q}><summary>{q}</summary><p><Inline text={a} /></p></details>)}
  </div>
);
