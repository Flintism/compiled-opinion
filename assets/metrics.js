/* Compiled Opinion — attention metrics v3 (cookieless).
 * Sends a few events to cookieless GoatCounter when present; silent otherwise.
 *
 * scroll_depth  : 25/50/75/100, once each per page load
 * section_view  : IntersectionObserver on h2[id] — the per-section attention map
 * engaged_read  : 30/90/180 s milestones while the tab is visible
 * exit_depth    : deepest scroll + seconds on page, sent once when leaving
 * verdict_cta   : click on the Short answer card's CTA
 * referral_click: any sponsored link, with seconds-on-page and deepest scroll
 * receipt_open  : a details.receipt "show the receipt" block was expanded
 * copy_code     : a code block was copied
 */
(() => {
  /* Cookieless analytics: only the events that matter for decisions are sent,
     as GoatCounter "event" paths (Cloudflare Web Analytics has no custom events,
     so with it these are simply dropped). No cookies, no personal data. */
  const KEEP = { verdict_cta: 1, referral_click: 1 };
  function send(name, params) {
    if (!KEEP[name] || !window.goatcounter || typeof window.goatcounter.count !== 'function') return;
    const p = params || {};
    const detail = p.sub || p.puzzle_id || '';
    window.goatcounter.count({ path: 'event/' + name + (detail ? '/' + detail : ''), title: location.pathname, event: true });
  }
  window.hcTrack = send;
  const page = document.body.className.replace('page-', '');
  let deepest = 0;
  const t0 = Date.now();
  const seconds = () => Math.round((Date.now() - t0) / 1000);

  /* ---- theme toggle: light/dark override, persisted ---- */
  const themeBtn = document.querySelector('.themetoggle');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyThemeLabel() {
    if (themeBtn) themeBtn.setAttribute('aria-label', document.documentElement.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  applyThemeLabel();
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) {}
      if (themeMeta) themeMeta.content = next === 'dark' ? '#0b1120' : '#ffffff';
      applyThemeLabel();
      send('theme_toggle', { theme: next });
    });
  }

  /* ---- reading progress bar ---- */
  const bar = document.querySelector('.progress');
  function paintBar() {
    if (!bar) return;
    const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const pct = total > 0 ? Math.min(1, window.scrollY / total) : 0;
    bar.style.transform = 'scaleX(' + pct + ')';
  }
  window.addEventListener('scroll', paintBar, { passive: true });
  paintBar();

  /* ---- scroll depth + deepest tracking ---- */
  const marks = { 25: false, 50: false, 75: false, 100: false };
  function onScroll() {
    const doc = document.documentElement;
    const total = doc.scrollHeight - doc.clientHeight;
    const pct = total > 0 ? Math.min(100, Math.round((window.scrollY / total) * 100)) : 100;
    if (pct > deepest) deepest = pct;
    for (const m in marks) {
      if (!marks[m] && pct >= Number(m)) {
        marks[m] = true;
        send('scroll_depth', { percent: Number(m) });
      }
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- per-section attention map ---- */
  const seen = new Set();
  function watchSections() {
    const heads = document.querySelectorAll('main h2[id]');
    if (!heads.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting && !seen.has(e.target.id)) {
          seen.add(e.target.id);
          send('section_view', { page, section: e.target.id });
        }
      }
    }, { rootMargin: '0px 0px -35% 0px' }); // counts as read when it clears the lower 35%
    heads.forEach((h) => io.observe(h));
  }
  watchSections();

  /* ---- engaged reading milestones (visible tab only) ---- */
  [30, 90, 180].forEach((s) => {
    setTimeout(() => {
      if (document.visibilityState === 'visible') send('engaged_read', { page, seconds: s });
    }, s * 1000);
  });

  /* ---- exit point ---- */
  let exitSent = false;
  function onLeave() {
    if (exitSent) return;
    exitSent = true;
    send('exit_depth', { page, deepest, seconds: seconds() });
  }
  window.addEventListener('pagehide', onLeave);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') onLeave();
  });

  /* ---- clicks: verdict CTA, sponsored links, receipts, code copies ---- */
  document.addEventListener('click', (e) => {
    const cta = e.target.closest && e.target.closest('.verdict .cta');
    if (cta) send('verdict_cta', { sub: page });

    const a = e.target.closest && e.target.closest('a[rel~="sponsored"]');
    if (a) {
      let sub = '';
      try { sub = new URL(a.href).searchParams.get('sub') || ''; } catch (err) {}
      send('referral_click', {
        sub: sub + (a.closest('.mobilecta') ? '-phonebar' : ''),
        seconds_on_page: seconds(),
        deepest_scroll: deepest,
        link_text: (a.textContent || '').trim().slice(0, 40)
      });
    }
  }, { capture: true });

  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (d.tagName === 'DETAILS' && d.classList.contains('receipt') && d.open) {
      send('receipt_open', { page, receipt: d.id || 'unnamed' });
    }
  }, { capture: true });

  document.addEventListener('copy', () => {
    const sel = window.getSelection && String(window.getSelection());
    const el = document.activeElement;
    if (sel && (el && (el.tagName === 'PRE' || el.tagName === 'CODE'))) {
      send('copy_code', { page });
    }
  });

  /* ---- phone free-plan bar: appears after the verdict, yields at the footer ---- */
  const mbar = document.querySelector('[data-mobilecta]');
  if (mbar) {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('mcta-dismissed') === '1'; } catch (e) {}
    const closeBtn = mbar.querySelector('.mc-close');
    const footer = document.querySelector('footer');
    function paintCta() {
      if (dismissed) { mbar.hidden = true; return; }
      const footerTop = footer ? footer.getBoundingClientRect().top : Infinity;
      mbar.hidden = !(window.scrollY > 620 && footerTop > window.innerHeight - 24);
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        dismissed = true;
        mbar.hidden = true;
        try { sessionStorage.setItem('mcta-dismissed', '1'); } catch (e) {}
        send('mobile_cta_dismiss', { page });
      });
    }
    window.addEventListener('scroll', paintCta, { passive: true });
    window.addEventListener('resize', paintCta);
    paintCta();
  }

  /* ---- wide screens: keep "On this page" open and highlight the current section ---- */
  const toc = document.querySelector('.tocbox');
  if (toc && window.matchMedia) {
    const wide = window.matchMedia('(min-width:1400px)');
    const sync = () => { if (wide.matches) toc.open = true; };
    sync(); wide.addEventListener && wide.addEventListener('change', sync);
    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    if ('IntersectionObserver' in window && heads.length) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          links.forEach((a) => a.classList.toggle('is-current', a.hash.slice(1) === e.target.id));
        });
      }, { rootMargin: '0px 0px -70% 0px' });
      heads.forEach((h) => io.observe(h));
    }
  }
})();
