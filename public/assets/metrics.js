/* Theme toggle, reading progress bar, phone CTA bar, TOC highlight. No analytics. */
(() => {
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
    });
  }

  const bar = document.querySelector('.progress');
  function paintBar() {
    if (!bar) return;
    const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const pct = total > 0 ? Math.min(1, window.scrollY / total) : 0;
    bar.style.transform = 'scaleX(' + pct + ')';
  }
  window.addEventListener('scroll', paintBar, { passive: true });
  paintBar();

  // Shows after the verdict, hides at the footer.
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
      });
    }
    window.addEventListener('scroll', paintCta, { passive: true });
    window.addEventListener('resize', paintCta);
    paintCta();
  }

  // Wide screens keep "On this page" open.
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
