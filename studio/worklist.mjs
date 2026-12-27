import { labelRecords } from './study.mjs';

// An older read must never replace a subsequent edit, example or file selection.
export function manageReads(form, status, example, inputs) {
  const pending = new Map();
  const cancel = () => pending.clear();
  example.addEventListener('click', cancel);
  form.addEventListener('input', event => pending.delete(event.target));
  form.addEventListener('submit', event => {
    if (!pending.size) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    status.textContent = 'Wait for the file to finish loading.';
  }, true);
  for (const input of inputs.values()) {
    const picker = document.getElementById(input.id + '-file');
    if (!picker || picker.type !== 'file') continue;
    picker.addEventListener('change', async () => {
      const file = picker.files[0];
      if (!file) return;
      const token = Symbol();
      const before = input.value;
      pending.set(input, token);
      picker.value = '';
      try {
        if (file.size > 1_048_576) throw new Error('Choose a file up to 1 MiB.');
        const text = await file.text();
        if (pending.get(input) !== token || input.value !== before) return;
        input.value = text;
        input.dispatchEvent(new Event('input', {bubbles:true}));
        status.textContent = 'Loaded ' + file.name + '.';
      } catch (error) {
        if (pending.get(input) === token) status.textContent = error.message;
      } finally {
        if (pending.get(input) === token) pending.delete(input);
      }
    });
  }
}

const format = value => String(value ?? '');
const number = s => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s.trim()) ? Number(s) : NaN;
const order = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'});
function compare(a, b) {
  const delta = number(a) - number(b);
  return Number.isFinite(delta) ? delta : order.compare(a, b);
}

export function worklist(parent, {columns, rows}, profile, exportRows) {
  function add(tag, node, text, className) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (className) el.className = className;
    node.append(el);
    return el;
  }
  const section = add('section', parent, null, 'worklist');
  add('h3', section, profile.title);
  const controls = add('div', section, null, 'wl-controls');
  const field = (tag, text) => add(tag, add('label', controls, text));
  const search = field('input', 'Search all rows');
  search.type = 'search';
  search.placeholder = 'Any column';
  search.autocomplete = 'off';
  const column = field('select', 'Review column');
  const option = (el, value, text) => { add('option', el, text).value = value; };
  columns.forEach((label, i) => option(column, i, label || 'Column '+(i+1)));
  const focus = profile.focus < columns.length ? profile.focus : 0;
  column.value = focus;
  const filter = field('select', 'Keep rows');
  const sort = field('select', 'Order by column');
  option(sort, '', 'Original order');
  option(sort, 'asc', 'Ascending');
  option(sort, 'desc', 'Descending');
  const actions = add('div', section, null, 'wl-actions');
  const button = (node, text, run) => {
    const el = add('button', node, text, 'secondary');
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  };
  const reset = button(actions, 'Reset view', () => {
    search.value = sort.value = '';
    column.value = focus;
    group();
    search.focus();
  });
  const download = button(actions, 'Export view as CSV', () => exportRows([columns, ...matches]));
  download.classList.add('wl-export');
  const info = add('p', section, '', 'wl-status');
  info.setAttribute('role', 'status');
  const scroll = add('div', section, null, 'table-scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label','Results table');
  const table = add('table', scroll);
  table.setAttribute('aria-label', 'Results');
  const heading = add('tr', add('thead', table));
  columns.forEach((label, i) => { add('th', heading, label || 'Column '+(i+1)).scope = 'col'; });
  const body = add('tbody', table);
  const nav = add('div', section, null, 'wl-actions');
  const previous = button(nav, 'Previous page', () => { page--; render(); scroll.focus(); });
  const next = button(nav, 'Next page', () => { page++; render(); scroll.focus(); });
  add('p', section, 'View CSV includes all matching rows in order. Print and table preview use the current page. The original download stays unchanged.', 'help');
  const size = 30;
  const cell = row => format(row[Number(column.value)]);
  let page, matches, counts, values;
  function group() {
    counts = new Map();
    for (const row of rows) {
      const key = cell(row);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    filter.replaceChildren();
    option(filter, '', 'All values');
    option(filter, 'repeat', 'Repeated values');
    option(filter, 'once', 'Unique values');
    option(filter, 'blank', 'Blank values');
    option(filter, 'filled', 'Filled values');
    // Bound the select size even for thousands of distinct IDs.
    values = counts.size <= 100 ? [...counts.keys()].filter(Boolean).sort(compare) : [];
    values.forEach((value, i) => option(filter, String(i), value.slice(0,72)+(value.length>72?'…':'')+' ('+counts.get(value)+')'));
    apply();
  }
  function apply() {
    const query = search.value.trim().toLocaleLowerCase();
    matches = rows.filter(row => {
      if (query && !row.some(v => format(v).toLocaleLowerCase().includes(query))) return false;
      const value = cell(row);
      switch (filter.value) {
        case '': return true;
        case 'repeat': return counts.get(value) > 1;
        case 'once': return counts.get(value) === 1;
        case 'blank': return !value.trim();
        case 'filled': return Boolean(value.trim());
        default: return value === values[Number(filter.value)];
      }
    });
    if (sort.value) {
      const sign = sort.value === 'desc' ? -1 : 1;
      matches.sort((a,b) => sign * compare(cell(a),cell(b)));
    }
    page = 0;
    render();
  }
  function render() {
    const start = page * size, end = Math.min(start + size, matches.length);
    const distinct = new Set(matches.map(cell)).size;
    info.textContent = matches.length
      ? 'Rows '+(start+1)+'–'+end+' of '+matches.length+' · '+rows.length+' total · '+distinct+' distinct in '+column.selectedOptions[0].textContent
      : 'No matches. Change your search or reset the view.';
    previous.disabled = !page;
    next.disabled = end >= matches.length;
    nav.hidden = matches.length <= size;
    scroll.hidden = !matches.length;
    download.disabled = !matches.length;
    reset.disabled = !search.value && !filter.value && !sort.value && !page && Number(column.value) === focus;
    const fragment = document.createDocumentFragment();
    for (const row of matches.slice(start, end)) {
      const tr = add('tr', fragment);
      for (const value of row) add('td', tr, format(value));
    }
    body.replaceChildren(fragment);
    labelRecords(table);
    scroll.scrollTop = scroll.scrollLeft = 0;
  }
  search.addEventListener('input', apply);
  column.addEventListener('change', group);
  filter.addEventListener('change', apply);
  sort.addEventListener('change', apply);
  group();
}
