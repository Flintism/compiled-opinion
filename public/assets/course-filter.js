/* Course catalogue filter. Without JavaScript, the category lists still work. */
(() => {
  const wrap = document.querySelector('.cidx-wrap');
  if (!wrap) return;
  const filter = wrap.querySelector('.cidx-filter');
  const input = filter.querySelector('input');
  const clear = filter.querySelector('button');
  const status = wrap.querySelector('.cidx-status');
  const nav = wrap.querySelector('.cidx-chips');
  const picks = wrap.querySelector('.cidx-picks');
  const groups = [...wrap.querySelectorAll('.cidx-group')].map(group => ({
    group,
    count: group.querySelector('summary .num'),
    rows: [...group.querySelectorAll('.cidx li')].map(row => ({
      row, name: row.querySelector('a').textContent.toLowerCase(),
    })),
  }));
  let prior = null;

  function update() {
    const query = input.value.trim().toLowerCase();
    if (query && !prior) prior = groups.map(({ group }) => group.open);
    let total = 0;
    groups.forEach(({ group, count, rows }, i) => {
      let matches = 0;
      rows.forEach(({ row, name }) => {
        row.hidden = !name.includes(query);
        if (!row.hidden) matches++;
      });
      group.hidden = matches === 0;
      if (query) group.open = matches > 0;
      else if (prior) group.open = prior[i];
      count.textContent = matches;
      total += matches;
    });
    if (!query) prior = null;
    nav.hidden = Boolean(query);
    if (picks) picks.hidden = Boolean(query);
    clear.hidden = !input.value;
    status.textContent = total === 0 ? 'No courses match. Try a language or part of a course name.'
      : total + (total === 1 ? ' course' : ' courses');
  }

  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    const target = document.getElementById(link.hash.slice(1));
    if (target) target.open = true;
  }));
  input.addEventListener('input', update);
  clear.addEventListener('click', () => {
    input.value = '';
    input.focus();
    update();
  });
  filter.hidden = false;
  status.hidden = false;
  update();
})();
