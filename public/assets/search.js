/* Site search: header button, Ctrl+K / Cmd+K / "/". Loads MiniSearch and the records only when the dialog first opens. */
(function () {
  var script = document.currentScript;
  var V = (script && script.getAttribute('data-v')) || '';
  var SHOW = { guides: 5, courses: 3, start: 5 };
  var btn = document.querySelector('.searchbtn');
  var idx = null, loading = null;
  var dlg, input, list, status, retry, active = -1, expanded = {};

  function loadScript(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = function () { s.remove(); fail(new Error('script')); };
      document.head.appendChild(s);
    });
  }

  function load() {
    if (idx) return Promise.resolve(idx);
    if (!loading) {
      loading = Promise.all([
        window.CoSearch ? 0 : loadScript('/assets/minisearch.js?v=' + V),
        fetch('/assets/search-index.json?v=' + V).then(function (r) { if (!r.ok) throw new Error('index'); return r.json(); })
      ]).then(function (r) {
        idx = window.CoSearch.makeIndex(window.MiniSearch, r[1]);
        return idx;
      }).catch(function (e) { loading = null; throw e; });
    }
    return loading;
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'searchdlg';
    dlg.setAttribute('aria-label', 'Search the site');
    dlg.innerHTML =
      '<form method="dialog" class="sd-form" role="search">' +
      '<label class="sd-label" for="sd-q">Search guides and courses</label>' +
      '<div class="sd-row"><input id="sd-q" type="search" role="combobox" autocomplete="off" spellcheck="false" placeholder="Try refund or Python" aria-controls="sd-list" aria-autocomplete="list" aria-expanded="false">' +
      '<button type="submit" class="sd-close" value="close" aria-label="Close search">Close</button></div>' +
      '<p class="sd-status" aria-live="polite"></p>' +
      '<button type="button" class="sd-retry" hidden>Try again</button>' +
      '<div id="sd-list" class="sd-list" role="listbox" aria-label="Search results" hidden></div>' +
      '<p class="sd-hint"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open, <kbd>Esc</kbd> to close</p>' +
      '</form>';
    document.body.appendChild(dlg);
    input = dlg.querySelector('#sd-q');
    list = dlg.querySelector('#sd-list');
    status = dlg.querySelector('.sd-status');
    retry = dlg.querySelector('.sd-retry');
    input.addEventListener('input', function () { expanded = {}; render(); });
    input.addEventListener('keydown', keys);
    list.addEventListener('click', function (e) {
      var more = e.target.closest('.sd-more');
      if (more) { expand(more.getAttribute('data-g')); }
    });
    retry.addEventListener('click', start);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', function () { if (btn) btn.focus(); });
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var seq = 0;
  function opt(attrs, inner, tag) {
    return '<' + tag + (tag === 'button' ? ' type="button"' : '') + ' role="option" aria-selected="false" tabindex="-1" id="sd-o' + (seq++) + '"' + attrs + '>' + inner + '</' + tag + '>';
  }

  function guideRow(g) {
    var ex = g.ex.map(function (p) { return p[1] ? '<mark>' + esc(p[0]) + '</mark>' : esc(p[0]); }).join('');
    return '<span class="sd-t">' + esc(g.t) + '</span>' + (g.h ? '<span class="sd-s">' + esc(g.h) + '</span>' : '') + '<span class="sd-d">' + ex + '</span>';
  }

  function courseRow(c) {
    var i = c.d.indexOf(', ');
    return '<span class="sd-t">' + esc(c.t) + '</span><span class="sd-m">' + esc(i < 0 ? c.d : c.d.slice(0, i) + ' · ' + c.d.slice(i + 2)) + '</span>';
  }

  function group(key, label, items, row, noun) {
    var shown = expanded[key] ? items : items.slice(0, SHOW[key]);
    var html = '<div role="group" aria-labelledby="sd-h-' + key + '" class="sd-g"><div class="sd-h" id="sd-h-' + key + '">' + label +
      (noun ? ' <span class="sd-n">' + items.length + '</span>' : '') + '</div>';
    shown.forEach(function (it, n) {
      html += opt(' href="' + esc(it.u) + '"' + (n === SHOW[key] && expanded[key] ? ' data-rev="1"' : ''), row(it), 'a');
    });
    if (items.length > shown.length) {
      html += opt(' data-g="' + key + '" class="sd-more"', 'Show all ' + items.length + ' ' + noun, 'button');
    }
    return html + '</div>';
  }

  function render() {
    if (!idx || !dlg.open) return;
    var q = input.value.trim();
    var r = window.CoSearch.search(idx, q);
    var html = '';
    seq = 0;
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (r.mode === 'empty' || r.mode === 'none') {
      status.textContent = r.mode === 'none' ? 'Nothing matches "' + q.slice(0, 40) + '". Try one of these pages.' : '';
      html = group('start', 'Start here', window.CoSearch.startHere, function (s) { return '<span class="sd-t">' + esc(s.t) + '</span>'; });
    } else {
      var parts = [];
      if (r.guides.length) parts.push(plural(r.guides.length, 'guide', 'guides'));
      if (r.courses.length) parts.push(plural(r.courses.length, 'course', 'courses'));
      status.textContent = (r.mode === 'close' ? 'No exact match for "' + q.slice(0, 40) + '". Showing close matches. ' : '') + parts.join(' and ');
      var g = r.guides.length ? group('guides', 'Guides', r.guides, guideRow, 'guides') : '';
      var c = r.courses.length ? group('courses', 'Courses', r.courses, courseRow, 'courses') : '';
      html = r.lead === 'courses' ? c + g : g + c;
    }
    list.innerHTML = html;
    list.hidden = !html;
    list.scrollTop = 0;
    input.setAttribute('aria-expanded', String(!list.hidden));
  }

  function expand(key) {
    expanded[key] = true;
    render();
    input.focus();
    var first = list.querySelector('[data-rev]');
    if (first) setActive(Array.prototype.indexOf.call(list.querySelectorAll('[role="option"]'), first));
  }

  function setActive(n) {
    var items = list.querySelectorAll('[role="option"]');
    active = n;
    items.forEach(function (li, i) { li.setAttribute('aria-selected', i === n ? 'true' : 'false'); });
    input.setAttribute('aria-activedescendant', 'sd-o' + n);
    items[n].scrollIntoView({ block: 'nearest' });
  }

  function move(n) {
    var total = list.querySelectorAll('[role="option"]').length;
    if (!total) return;
    setActive(active === -1 ? (n > 0 ? 0 : total - 1) : (active + n + total) % total);
  }

  function keys(e) {
    if (e.isComposing) return;
    if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var pick = list.querySelectorAll('[role="option"]')[active > -1 ? active : 0];
      if (pick) pick.click();
    }
  }

  function start() {
    retry.hidden = true;
    status.textContent = 'Loading…';
    load().then(render).catch(function () {
      status.textContent = 'Search could not load. Use the menu, or try again.';
      retry.hidden = false;
    });
  }

  function open() {
    if (!dlg) build();
    if (dlg.open) { input.focus(); return; }
    dlg.showModal();
    input.value = '';
    expanded = {};
    input.focus();
    if (idx) render(); else start();
  }

  if (btn) btn.addEventListener('click', open);
  document.addEventListener('keydown', function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); open(); }
    else if (e.key === '/' && !typing) { e.preventDefault(); open(); }
  });
  if (btn && /Mac|iPhone|iPad/.test(navigator.userAgent)) {
    var kb = btn.querySelector('.sb-kbd');
    if (kb) kb.textContent = '⌘K';
  }
})();
