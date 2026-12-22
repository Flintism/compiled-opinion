import type { ReactNode } from 'react';
import coddy from '../../data/coddy.json';
import scrimba from '../../data/scrimba.json';
import { formatDate } from '../../lib/format';

/** The one-paragraph answer at the top of a page. */
export const Answer = ({ children }: { children: ReactNode }) => <p className="lede">{children}</p>;

export const Verdict = ({ title = 'Short answer', children }: { title?: string; children: ReactNode }) => (
  <div className="verdict"><h2>{title}</h2>{children}</div>
);

export const KeyNums = ({ children }: { children: ReactNode }) => <section className="keynums" aria-label="Key numbers">{children}</section>;
export const KeyNum = ({ value, children }: { value: ReactNode; children: ReactNode }) => (
  <div className="keynum"><span className="kn-value">{value}</span><span className="kn-label">{children}</span></div>
);

type Tone = 'good' | 'warn' | 'bad' | 'neutral';
/** A claim from the product, what was seen, and whether it held up. `children` is the footer line. */
/** `who` names the source of the claim when it isn't Coddy ("Mimo says", "The common advice"). */
export function Claim({ says, where, saw, tone = 'neutral', label, who = 'Coddy says', children }: { says: ReactNode; where: ReactNode; saw: ReactNode; tone?: Tone; label: string; who?: string; children?: ReactNode }) {
  return (
    <article className="claim">
      <p className="claim-says"><span className="claim-who">{who}</span> {says}</p>
      <p className="claim-where">{where}</p>
      <p className="claim-saw"><span className="claim-who">We saw</span> {saw}</p>
      <div className="claim-foot"><span className={`vchip vchip-${tone}`}>{label}</span> {children}</div>
    </article>
  );
}

/** "What this page is based on" slip. `updated` is the page's dateModified. */
export const Receipt = ({ rows, updated }: { rows: [string, string][]; updated: string }) => (
  <aside className="slip" aria-label="What this page is based on">
    <p className="rc-head"><span className="rc-title">The receipt</span><span className="stamp-check">UPDATED {formatDate(updated).toUpperCase()}</span></p>
    <dl>{rows.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}</dl>
  </aside>
);

export const Table = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <div className="tablewrap" tabIndex={0} role="region" aria-label={caption}><table><caption>{caption}</caption>{children}</table></div>
);

export const ProsCons = ({ pros, cons }: { pros: string[]; cons: string[] }) => (
  <div className="proscons">
    <div><h3>Pros</h3><ul>{pros.map((p) => <li key={p}>{p}</li>)}</ul></div>
    <div><h3>Cons</h3><ul>{cons.map((c) => <li key={c}>{c}</li>)}</ul></div>
  </div>
);

export const PickIf = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="pickif"><h3>Pick {name} if</h3>{children}</div>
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
      {checked && <small className="price-checked"> (checked {formatDate(checkedAt)})</small>}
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
    <div className="faqcard">
      {items.map(({ q, a }) => <details className="faqitem" key={q}><summary>{q}</summary><p><Inline text={a} /></p></details>)}
    </div>
  );
}
