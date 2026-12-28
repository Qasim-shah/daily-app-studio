// Keep the existing solver and session storage. Supply one reviewed file
// picker per text field in place of the automatic file-to-text binding.
export function mountReviewed(mount, app, csv) {
  const fields = app.fields.map(({ file, ...field }) => field);
  mount({ ...app, fields }, csv);
  const form = document.querySelector('.workspace form');
  const status = form.querySelector('#form-status');
  const open = new Set();
  const reset = [];
  for (const field of app.fields) {
    if (!field.file) continue;
    const input = document.getElementById(field.id);
    const group = input.closest('.field');
    const add = (parent, tag, cls, text = '') => {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      parent.append(el);
      return el;
    };
    const button = (parent, title, click) => {
      const el = add(parent, 'button', 'secondary', title);
      el.type = 'button';
      el.addEventListener('click', click);
      return el;
    };
    const name = 'Choose file to preview';
    const label = add(group, 'label', 'file-label', name);
    const picker = add(label, 'input', '');
    picker.type = 'file';
    picker.id = label.htmlFor = field.id + '-file';
    picker.accept = field.file;
    picker.setAttribute('aria-label', name + ' · ' + field.label);
    const panel = add(group, 'section', 'text-import');
    panel.setAttribute('aria-label', 'Preview · ' + field.label);
    const heading = add(panel, 'strong', 'import-name');
    const info = add(panel, 'p', 'import-stats');
    const preview = add(panel, 'pre', 'import-preview');
    preview.tabIndex = 0;
    preview.setAttribute('role', 'region');
    preview.setAttribute('aria-label', field.label + ' preview');
    const actions = add(panel, 'div', 'import-actions');
    const apply = button(actions, '', () => {
      if (!pending) return;
      if (pending.before !== input.value) {
        close();
        status.textContent = 'Your text changed. Preview the file again.';
      } else {
        const next = pending.text;
        if (next !== input.value) backup = input.value;
        close();
        input.value = next;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        status.textContent = field.label + ' updated. Run again to refresh results.';
      }
      input.focus();
    });
    apply.className = 'primary';
    button(actions, 'Cancel', () => {
      close();
      status.textContent = 'Preview canceled. Current text kept.';
      picker.focus();
    });
    const history = add(group, 'div', 'import-actions');
    history.setAttribute('role', 'group');
    history.setAttribute('aria-label', field.label + ' recovery');
    button(history, 'Review previous text', () => show(backup, 'Before the last import', true));
    button(history, 'Forget previous text', () => {
      backup = undefined;
      close();
      status.textContent = 'Previous text discarded.';
      picker.focus();
    });
    let version = 0, pending, backup;
    function close() {
      version++;
      open.delete(picker);
      pending = undefined;
      panel.hidden = true;
      history.hidden = backup === undefined;
      heading.textContent = info.textContent = preview.textContent = '';
    }
    function show(text, title, restore = false) {
      pending = { before: input.value, text };
      open.add(picker);
      heading.textContent = title;
      const lines = text ? text.split('\n').length : 0;
      info.textContent = lines.toLocaleString() + (lines === 1 ? ' line' : ' lines') +
        ' · ' + text.length.toLocaleString() + ' characters' + (text.length > 600 ? ' · first 600 shown' : '');
      preview.textContent = text ? text.slice(0, 600) : '(empty field)';
      preview.scrollTop = 0;
      apply.textContent = restore ? 'Restore previous text' : input.value ? 'Replace text' : 'Use text';
      apply.setAttribute('aria-label', apply.textContent + ' · ' + field.label);
      panel.hidden = false;
      history.hidden = true;
      status.textContent = 'Preview ready. ' + field.label + ' is unchanged.';
      if (restore || document.activeElement === picker) apply.focus();
    }
    close();
    reset.push(close);
    input.addEventListener('input', () => {
      if (open.has(picker)) status.textContent = 'Preview closed. Your edits are preserved.';
      close();
    });
    window.addEventListener('pagehide', () => { backup = undefined; close(); });
    picker.addEventListener('input', event => event.stopPropagation());
    picker.addEventListener('change', async event => {
      event.stopPropagation();
      const file = picker.files[0];
      picker.value = '';
      if (!file) return;
      close();
      const token = version, original = input.value;
      open.add(picker);
      history.hidden = true;
      status.textContent = 'Preparing preview…';
      try {
        if (file.size > 1_048_576) throw new Error('Choose a file up to 1 MiB.');
        const bytes = await file.arrayBuffer();
        if (token !== version) return;
        if (input.value !== original) { close(); status.textContent = 'Your edits are preserved.'; return; }
        let text;
        try {
          text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n');
        } catch {
          throw new Error('Save the file as UTF-8 and try again.');
        }
        if (!text.trim()) throw new Error('The file is empty.');
        if (text.includes('\0')) throw new Error('Choose a plain text file.');
        show(text, file.name);
      } catch (error) {
        if (token !== version) return;
        close();
        status.textContent = (error.message || 'Unable to read file.') + ' Current text kept.';
      }
    });
  }
  form.addEventListener('click', event => {
    if (event.target.closest('.actions .secondary, .ds-restore button')) reset.forEach(close => close());
  }, true);
  form.addEventListener('submit', event => {
    if (!open.size) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    status.textContent = 'Finish or cancel each file preview before running.';
    form.querySelector('.text-import:not([hidden]) .primary')?.focus();
  }, true);
}
