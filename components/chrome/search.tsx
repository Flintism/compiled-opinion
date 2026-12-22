'use client';

import { useDocsSearch } from 'fumadocs-core/search/client';
import { useEffect, useRef, useState } from 'react';
import { rankHits } from '../../lib/search-rank';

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
      <button type="button" ref={button} className="searchbtn" aria-labelledby="site-search-label site-search-shortcut" aria-keyshortcuts="Control+K Meta+K" title="Search (Ctrl+K)" onClick={open}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <span className="sb-label" id="site-search-label">Search</span> <kbd className="sb-kbd" id="site-search-shortcut">Ctrl K</kbd>
      </button>
      <dialog ref={dialog} className="searchdlg" aria-label="Search the site"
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
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.min(hits.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Enter' && hits[Math.max(active, 0)]) {
      window.location.href = hits[Math.max(active, 0)].url;
    }
  };
  const status = error ? 'Search could not load. Check your connection and try again.'
    : isLoading ? 'Searching…' : search && !hits.length ? `Nothing matches "${search}".` : search ? `${hits.length} results` : '';
  return (
    <form method="dialog" className="sd-form" role="search">
      <label className="sd-label" htmlFor="sd-q">Search guides</label>
      <div className="sd-row">
        <input id="sd-q" ref={input} type="search" role="combobox" autoComplete="off" spellCheck={false} placeholder="Try refund or Python" value={search}
          aria-controls="sd-list" aria-autocomplete="list" aria-expanded={hits.length > 0} aria-activedescendant={active >= 0 ? `sd-o${active}` : undefined}
          onChange={(e) => onSearchChange(e.target.value)} onKeyDown={keys} />
        <button type="submit" className="sd-close" value="close" aria-label="Close search">Close</button>
      </div>
      <p className="sd-status" aria-live="polite">{status}</p>
      <div id="sd-list" className="sd-list" role="listbox" aria-label="Search results" hidden={!hits.length}>
        {hits.map((hit, i) => (
          <a key={hit.id} id={`sd-o${i}`} href={hit.url} role="option" aria-selected={i === active}>
            <span className="sd-t">{hit.type === 'page' ? hit.content : hit.breadcrumbs?.[0]}</span>
            {hit.type !== 'page' && <span className="sd-d">{hit.content}</span>}
          </a>
        ))}
      </div>
      <p className="sd-hint"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</p>
    </form>
  );
}
