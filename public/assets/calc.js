/* Compiled Opinion — "When will I finish?" calculator.
   Model (from the 19 Nov 2026 free-account test and Coddy's help centre):
   - catalogue lesson counts approximate the workload; the model assigns one energy per page
   - Free model: one session per study day, starting with 6 energy and no in-session refill
   - Plus: no energy cap, so your own pace is the limit
   Data: courses.json, written by the build from the 18 Nov 2026 catalogue crawl. */
(() => {
  const root = document.querySelector('[data-calc]');
  if (!root) return;
  const FREE_PER_SESSION = 6;
  const PLUS_MONTHLY = 9.99; // USD, Coddy web checkout, seen 19 Nov 2026
  const PATTERNS = { 1: [6], 2: [2, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
  const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const $ = (s) => root.querySelector(s);
  const courseSel = $('#calc-course');
  const daysIn = $('#calc-days');
  const paceIn = $('#calc-pace');
  const daysOut = $('[data-days-out]');
  const paceOut = $('[data-pace-out]');
  const out = $('[data-result]');
  const copyBtn = $('[data-copy]');
  const src = document.currentScript && document.currentScript.src;
  const dataUrl = new URL('courses.json', src || location.href);

  const fmt = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  // walk the calendar from today, counting only the chosen study weekdays
  function finishDate(studyDays, perWeek) {
    const days = PATTERNS[perWeek] || PATTERNS[5];
    const d = new Date(); d.setHours(12, 0, 0, 0);
    let left = studyDays;
    let guard = 0;
    while (left > 0 && guard++ < 4000) {
      if (days.includes(d.getDay())) { left -= 1; if (!left) break; }
      d.setDate(d.getDate() + 1);
    }
    return d;
  }
  const daysBetween = (a, b) => Math.max(0, Math.round((b - a) / 86400000));

  let courses = [];
  function render() {
    const c = courses.find((x) => x[0] === courseSel.value);
    if (!c) return;
    const lessons = c[2];
    const perWeek = +daysIn.value;
    const pace = +paceIn.value;
    daysOut.textContent = plural(perWeek, 'day') + ' a week';
    paceOut.textContent = plural(pace, 'lesson') + ' a sitting';

    const freeRate = Math.min(pace, FREE_PER_SESSION);
    const freeStudy = Math.ceil(lessons / freeRate);
    const plusStudy = Math.ceil(lessons / pace);
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const freeEnd = finishDate(freeStudy, perWeek);
    const plusEnd = finishDate(plusStudy, perWeek);
    const freeSpan = daysBetween(today, freeEnd) + 1;
    const plusSpan = daysBetween(today, plusEnd) + 1;
    const saved = freeSpan - plusSpan;
    const months = Math.max(1, Math.ceil(plusSpan / 30.4));
    const cost = (months * PLUS_MONTHLY).toFixed(2);

    let verdict;
    if (saved <= 0) {
      verdict = `<strong>Free and Plus both take ${plural(freeStudy, 'session')} in this estimate.</strong>`;
    } else {
      verdict = `<strong>Plus could finish ${plural(saved, 'day')} sooner in this model.</strong> Rough Plus cost: US$${cost}, using ${plural(months, 'month')} at the web price checked on 28 November 2026. Check your actual price and renewal date before paying.`;
    }
    const max = Math.max(freeSpan, plusSpan);
    const bar = (label, span, end, cls) => `<div class="cbar ${cls}">
<span class="cbar-label">${label}</span>
<span class="cbar-track"><span class="cbar-fill" style="width:${Math.max(4, (span / max) * 100)}%"></span></span>
<span class="cbar-value">${fmt(end)} <small>${plural(span, 'day')}</small></span></div>`;

    out.innerHTML = `<p class="calc-course"><strong>${esc(c[1])}</strong>: ${plural(lessons, 'lesson page')} in the November 2026 catalogue.</p>
<p>Assumed study days: ${perWeek === 7 ? 'every day' : PATTERNS[perWeek].map((day) => WEEKDAYS[day]).join(', ')}. The estimate uses one energy per lesson page and six starting energy per Free session. Actual use varies.</p>
<div class="cbars" role="img" aria-label="Free plan finishes ${fmt(freeEnd)}; Plus finishes ${fmt(plusEnd)}">
${bar('Free plan', freeSpan, freeEnd, 'is-free')}
${bar('Plus', plusSpan, plusEnd, 'is-plus')}
</div>
<p class="calc-verdict">${verdict}</p>
<p class="calc-go"><a href="${esc(c[4] || 'https://coddy.tech/onboard')}" rel="nofollow">Open ${esc(c[1])} on Coddy</a></p>`;

    const q = new URLSearchParams({ course: c[0], days: perWeek, pace });
    history.replaceState(null, '', '?' + q.toString());
  }

  fetch(dataUrl).then((r) => r.json()).then((data) => {
    courses = data.courses;
    const groups = {};
    courses.forEach((c) => { (groups[c[3]] = groups[c[3]] || []).push(c); });
    courseSel.textContent = '';
    Object.keys(groups).sort().forEach((g) => {
      const og = document.createElement('optgroup');
      og.label = g;
      groups[g].sort((a, b) => a[1].localeCompare(b[1])).forEach((c) => {
        const o = document.createElement('option');
        o.value = c[0]; o.textContent = `${c[1]} (${c[2]} lessons)`;
        og.append(o);
      });
      courseSel.append(og);
    });
    const q = new URLSearchParams(location.search);
    const want = q.get('course');
    courseSel.value = courses.some((c) => c[0] === want) ? want : (courses.find((c) => c[0] === 'python') || courses[0])[0];
    if (q.get('days')) daysIn.value = Math.min(7, Math.max(1, +q.get('days') || 5));
    if (q.get('pace')) paceIn.value = Math.min(30, Math.max(1, +q.get('pace') || 8));
    root.hidden = false;
    render();
  }).catch(() => { out.textContent = 'The course list did not load. Refresh the page to try again.'; root.hidden = false; });

  [courseSel, daysIn, paceIn].forEach((el) => el.addEventListener('input', render));
  if (copyBtn) copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(location.href).then(() => {
      copyBtn.textContent = 'Link copied';
      setTimeout(() => { copyBtn.textContent = 'Copy a link to this result'; }, 1800);
    }).catch(() => { copyBtn.textContent = 'Copy the address bar instead'; });
  });
})();
