'use client';

import { useDocsSearch } from 'fumadocs-core/search/client';
import { useEffect, useRef, useState } from 'react';
import { rankHits } from '../../lib/search-rank';

// Button classes are the precomputed output of the ui/button variants, so the class-merge engine stays out of client JS.

type Result = { id: string; url: string; type: string; content: string; breadcrumbs?: string[] };

/** Header button, Ctrl/Cmd+K, and a <dialog> that loads the static index on first open. */
export function SearchButton() {
  const button = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const open = () => { setOpened(true); dialog.current?.showModal(); };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <>
      <button type="button" ref={button} className={"inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 border-input bg-card hover:bg-muted min-h-11 searchbtn size-11 px-0 text-muted-foreground max-lg:border-transparent max-lg:bg-transparent lg:h-9 lg:min-h-9 lg:w-auto lg:px-3"} aria-labelledby="site-search-label site-search-shortcut" aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K)" onClick={open}>
        <svg className="size-5 lg:size-4" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span className="sb-label hidden lg:inline" id="site-search-label">Search</span> <kbd className="sb-kbd hidden rounded border bg-muted px-1.5 font-mono text-xs lg:inline" id="site-search-shortcut">Ctrl K</kbd>
      </button>
      <dialog ref={dialog} className="searchdlg mx-auto mt-[10dvh] w-[min(36rem,calc(100%-2rem))] rounded-xl border bg-popover p-0 text-popover-foreground shadow-2xl backdrop:bg-black/50" aria-label="Search the site"
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        onClose={() => button.current?.focus()}>
        {opened && <SearchForm />}
      </dialog>
    </>
  );
}

/** A second way into the header's search dialog, for pages like the 404. */
export const OpenSearch = () => (
  <button type="button" className="cta" onClick={() => document.querySelector<HTMLButtonElement>('header.site .searchbtn')?.click()}>Search the site</button>
);

function SearchForm() {
  const { search, onSearchChange, data, error, isLoading } = useDocsSearch({ type: 'static', from: '/search.json', search: { limit: 400 } }); // every matching page, so rankHits can lift the one named for the query
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  // Page and heading hits are enough; the text hits repeat them.
  const hits = rankHits((data?.items ?? []) as Result[], search);
  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => setActive(-1), [search]);
  useEffect(() => { document.getElementById(`sd-o${active}`)?.scrollIntoView({ block: 'nearest' }); }, [active]); // braces: newer Chrome returns a promise here
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.min(hits.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Escape') { // type=search would only clear the field first
      e.preventDefault();
      e.currentTarget.closest('dialog')?.close();
    } else if (e.key === 'Enter' && hits[Math.max(active, 0)]) {
      window.location.href = hits[Math.max(active, 0)].url;
    }
  };
  const status = error ? 'Search could not load. Check your connection and try again.'
    : isLoading ? 'Searching…' : search && !hits.length ? `Nothing matches "${search}".` : search ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'}` : '';
  return (
    <form method="dialog" className="sd-form p-4" role="search">
      <label className="sd-label mb-2 block text-sm font-semibold" htmlFor="sd-q">Search guides</label>
      <div className="sd-row flex gap-2">
        <input id="sd-q" className="h-11 min-w-0 flex-1 rounded-[10px] border border-input bg-card px-3 text-base placeholder:text-muted-foreground" ref={input} type="search" role="combobox" autoComplete="off" spellCheck={false} placeholder="Try refund or Python" value={search}
          aria-controls="sd-list" aria-autocomplete="list" aria-expanded={hits.length > 0} aria-activedescendant={active >= 0 ? `sd-o${active}` : undefined}
          onChange={(e) => onSearchChange(e.target.value)} onKeyDown={keys} />
        <button type="submit" className={"inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border border-transparent text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 text-foreground hover:bg-muted min-h-11 px-4 sd-close"} value="close" aria-label="Close search">Close</button>
      </div>
      <p className="sd-status my-2 text-sm text-muted-foreground empty:my-1" aria-live="polite">{status}</p>
      <div id="sd-list" className="sd-list max-h-[50dvh] overflow-y-auto overscroll-contain" role="listbox" aria-label="Search results" hidden={!hits.length}>
        {hits.map((hit, i) => (
          <a key={hit.id} id={`sd-o${i}`} href={hit.url} role="option" aria-selected={i === active} className={`block rounded-lg px-3 leading-snug hover:bg-muted aria-selected:bg-accent aria-selected:text-accent-foreground ${hit.type === 'page' ? 'mt-1 py-2' : 'ml-3 rounded-l-none border-l py-1.5'}`}>
            <span className="sd-t block text-sm font-semibold">{hit.type === 'page' ? hit.content : hit.breadcrumbs?.[0]}</span>
            {hit.type !== 'page' && <span className="sd-d block truncate text-[.8125rem] text-muted-foreground">{hit.content}</span>}
          </a>
        ))}
      </div>
      <p className="sd-hint mt-3 hidden border-t pt-3 text-xs text-muted-foreground md:block [&_kbd]:mr-1 [&_kbd]:rounded [&_kbd]:border [&_kbd]:bg-muted [&_kbd]:px-1.5 [&_kbd]:font-mono"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</p>
    </form>
  );
}
