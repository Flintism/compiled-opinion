/* Site search: header button, Ctrl+K / Cmd+K / "/". Runs fully in the browser
   from /assets/search-index.json, which build.mjs writes. No third parties. */
(function () {
  var script = document.currentScript;
  var BASE = (script && script.getAttribute('data-base')) || '';
  var btn = document.querySelector('.searchbtn');
  var index = null;
  var dlg, input, list, status, active = -1, results = [];

  function load() {
    if (index) return Promise.resolve(index);
    return fetch(BASE + '/assets/search-index.json?v=' + (script.getAttribute('data-v') || ''))
      .then(function (r) { if (!r.ok) throw new Error('Search index unavailable'); return r.json(); })
      .then(function (d) { index = d; return d; });
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'searchdlg';
    dlg.setAttribute('aria-label', 'Search the site');
    dlg.innerHTML =
      '<form method="dialog" class="sd-form" role="search">' +
      '<label class="sd-label" for="sd-q">Search articles and courses</label>' +
      '<div class="sd-row"><input id="sd-q" type="search" role="combobox" autocomplete="off" spellcheck="false" placeholder="Try: free plan, Python, Mimo, refunds" aria-controls="sd-list" aria-autocomplete="list" aria-expanded="false">' +
      '<button type="submit" class="sd-close" value="close" aria-label="Close search">Close</button></div>' +
      '<p class="sd-status" aria-live="polite"></p>' +
      '<ul id="sd-list" class="sd-list" role="listbox" aria-label="Search results" hidden></ul>' +
      '<p class="sd-hint"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</p>' +
      '</form>';
    document.body.appendChild(dlg);
    input = dlg.querySelector('#sd-q');
    list = dlg.querySelector('#sd-list');
    status = dlg.querySelector('.sd-status');
    input.addEventListener('input', render);
    input.addEventListener('keydown', keys);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (btn) btn.focus(); });
  }

  function norm(s) { return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }

  function score(item, terms) {
    var t = norm(item.t), d = norm(item.d), k = norm(item.k), s = 0;
    for (var i = 0; i < terms.length; i++) {
      var w = terms[i];
      if (t.indexOf(w) === 0) s += 6;
      else if (t.indexOf(' ' + w) > -1) s += 5;
      else if (t.indexOf(w) > -1) s += 4;
      else if (k.indexOf(w) > -1) s += 2;
      else if (d.indexOf(w) > -1) s += 1;
      else return 0;
    }
    return s + (item.type === 'article' ? 1.5 : 0);
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* Course meta ("219 lessons, Core languages") goes on two lines, the
     category on its own, so nothing gets cut mid-word by an ellipsis. */
  function desc(r) {
    if (r.type !== 'course') return '<span class="sd-d">' + esc(r.d) + '</span>';
    var i = r.d.indexOf(', ');
    if (i < 0) return '<span class="sd-d">' + esc(r.d) + '</span>';
    return '<span class="sd-d sd-d--course"><span class="sd-count">' + esc(r.d.slice(0, i)) + '</span>' +
      '<span class="sd-cat">' + esc(r.d.slice(i + 2)) + '</span></span>';
  }

  function render() {
    if (!index || !dlg.open) return;
    var q = norm(input.value.trim());
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (!q) {
      results = index.filter(function (i) { return i.type === 'article'; }).slice(0, 8);
      status.textContent = 'Popular pages';
    } else {
      var terms = q.split(/\s+/);
      results = index
        .map(function (i) { return { i: i, s: score(i, terms) }; })
        .filter(function (r) { return r.s > 0; })
        .sort(function (a, b) { return b.s - a.s; })
      var total = results.length;
      results = results.slice(0, 12).map(function (r) { return r.i; });
      status.textContent = !results.length ? 'No match. Try a course name or a question like "is it free".'
        : total > results.length ? 'Top ' + results.length
        : results.length + (results.length === 1 ? ' result' : ' results');
    }
    list.innerHTML = results.map(function (r, n) {
      return '<li role="presentation"><a role="option" aria-selected="false" tabindex="-1" id="sd-o' + n + '" href="' + BASE + r.u + '">' +
        '<span class="sd-type sd-type--' + (r.type === 'course' ? 'course' : 'article') + '">' + (r.type === 'course' ? 'Course' : 'Article') + '</span>' +
        '<span class="sd-t">' + esc(r.t) + '</span>' + desc(r) + '</a></li>';
    }).join('');
    list.hidden = !results.length;
    list.scrollTop = 0;
    input.setAttribute('aria-expanded', String(!list.hidden));
  }

  function move(n) {
    var items = list.querySelectorAll('[role="option"]');
    if (!items.length) return;
    active = active === -1 ? (n > 0 ? 0 : items.length - 1) : (active + n + items.length) % items.length;
    items.forEach(function (li, i) { li.setAttribute('aria-selected', i === active ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', 'sd-o' + active);
    items[active].scrollIntoView({ block: 'nearest' });
  }

  function keys(e) {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var pick = results[active > -1 ? active : 0];
      if (pick) location.href = BASE + pick.u;
    }
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) { input.focus(); return; }
    dlg.showModal();
    input.value = '';
    input.focus();
    if (index) { render(); return; }
    status.textContent = 'Loading…';
    load().then(render).catch(function () { status.textContent = 'Search could not load. Use the menu instead.'; });
  }

  if (btn) btn.addEventListener('click', open);
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
  });
  if (btn && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) {
    var kb = btn.querySelector('.sb-kbd');
    if (kb) kb.textContent = '⌘K';
  }
})();
