function add(parent, tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  parent.append(node);
  return node;
}
function button(parent, label, action) {
  const control = add(parent, 'button', label, 'secondary');
  control.type = 'button';
  control.addEventListener('click', action);
  return control;
}

// Source ranges are UTF-16 offsets, the same units used by setSelectionRange.
export function review(parent, locations, inputs, values) {
  if (!locations?.length) return;
  let active = 0;
  const box = add(parent, 'div', null, 'writing-review');
  const status = add(box, 'div');
  status.setAttribute('role', 'status');
  const position = add(status, 'strong');
  const excerpt = add(status, 'p');
  const controls = add(box, 'div', null, 'writing-actions');
  const show = index => {
    active = (index + locations.length) % locations.length;
    const {field, start, end, label} = locations[active];
    position.textContent = (active + 1) + ' of ' + locations.length + ' · ' + label;
    const text = values[field];
    const left = Math.max(0, start - 45);
    excerpt.textContent = (left ? '…' : '') + text.slice(left, start);
    const selection = text.slice(start, end);
    add(excerpt, 'mark', selection.length > 180 ? selection.slice(0, 180) + '…' : selection || 'Blank line');
    excerpt.append(text.slice(end, end + 45) + (text.length > end + 45 ? '…' : ''));
  };
  if (locations.length > 1) {
    button(controls, 'Previous', () => show(active - 1));
    button(controls, 'Next', () => show(active + 1));
  }
  const jump = button(controls, 'Show in draft', () => {
    if (Array.from(inputs).some(([key, node]) => node.value !== values[key])) {
      position.textContent = 'Inputs changed. Run again to refresh the matches.';
      return;
    }
    const {field, start, end} = locations[active];
    const input = inputs.get(field);
    input.focus();
    input.setSelectionRange(start, end);
    input.scrollIntoView({block: 'center'});
  });
  jump.className = 'primary';
  show(0);
}

export function outlineControls(parent) {
  const root = parent.querySelector('.outline-list');
  const tools = document.createElement('div');
  tools.className = 'writing-review';
  root.before(tools);
  const label = add(tools, 'label', 'Find an outline item');
  const search = add(label, 'input');
  search.type = 'search';
  const count = add(tools, 'p');
  count.setAttribute('role', 'status');
  const actions = add(tools, 'div', null, 'writing-actions');
  const branches = [...root.querySelectorAll('details')];
  const items = [...root.querySelectorAll('li')].reverse();
  const setOpen = open => {
    search.value = '';
    restore();
    for (const branch of branches) branch.open = open;
  };
  if (branches.length) {
    button(actions, 'Expand all', () => setOpen(true));
    button(actions, 'Collapse all', () => setOpen(false));
  }
  let saved;
  function restore() {
    for (const item of items) {
      item.hidden = false;
      item.classList.remove('writing-match');
    }
    if (saved) branches.forEach((branch, i) => { branch.open = saved[i]; });
    saved = undefined;
    count.textContent = '';
  }
  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    if (!query) return restore();
    saved ??= branches.map(branch => branch.open);
    let hits = 0;
    for (const item of items) {
      const branch = item.querySelector(':scope > details');
      const text = branch ? branch.querySelector('summary').textContent : item.textContent;
      const matches = text.toLocaleLowerCase().includes(query);
      if (matches) hits++;
      item.classList.toggle('writing-match', matches);
      const hasChild = branch?.querySelector(':scope > ul > li:not([hidden])');
      item.hidden = !matches && !hasChild;
      if (branch) branch.open = Boolean(hasChild);
    }
    count.textContent = hits + (hits === 1 ? ' match' : ' matches') + ' · clear search to restore the full outline';
  });
}
