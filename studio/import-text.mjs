// File reads only prepare a preview. The user explicitly decides what to keep.
export function importText(input, picker, label, status) {
  const limit = 1_048_576;
  const group = picker.closest('.field');
  function add(parent, tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(parent, name, fn, style = 'secondary') {
    const el = add(parent, 'button', style, name);
    el.type = 'button';
    el.setAttribute('aria-label', name + ' · ' + label);
    el.addEventListener('click', fn);
    return el;
  }
  const panel = add(group, 'section', 'text-import');
  panel.setAttribute('aria-label', 'Import into ' + label);
  const title = add(panel, 'strong', 'import-name');
  const metrics = add(panel, 'p', 'import-stats');
  const preview = add(panel, 'pre', 'import-preview');
  preview.tabIndex = 0;
  preview.setAttribute('role', 'region');
  preview.setAttribute('aria-label', 'Text preview for ' + label);
  const actions = add(panel, 'div', 'import-actions');
  const replace = button(actions, 'Replace text', () => apply(false), 'primary');
  const append = button(actions, 'Append on new line', () => apply(true));
  button(actions, 'Cancel', () => {
    reset();
    status.textContent = 'Import canceled. Current text kept.';
    picker.focus();
  });
  const recovery = add(group, 'div', 'import-actions');
  button(recovery, 'Review previous text', () => show(previous, 'Before the last import', true));
  button(recovery, 'Forget previous text', () => {
    previous = undefined;
    recovery.hidden = true;
    status.textContent = 'Previous text discarded.';
    picker.focus();
  });

  let ticket = 0, pending, previous;
  function reset() {
    ticket++;
    pending = undefined;
    panel.hidden = true;
    recovery.hidden = previous === undefined;
    preview.textContent = title.textContent = metrics.textContent = '';
  }
  function show(text, name, restoring = false) {
    reset();
    pending = { text, current: input.value };
    title.textContent = name;
    const lines = text ? text.split('\n').length : 0;
    metrics.textContent = lines.toLocaleString() + (lines === 1 ? ' line' : ' lines') +
      ' · ' + text.length.toLocaleString() + ' characters' +
      (text.length > 600 ? ' · first 600 shown' : '');
    preview.textContent = text ? text.slice(0, 600) : '(empty field)';
    const verb = restoring ? 'Restore previous text' : input.value ? 'Replace text' : 'Use text';
    replace.textContent = verb;
    replace.setAttribute('aria-label', verb + ' · ' + label);
    append.hidden = restoring || !input.value;
    recovery.hidden = true;
    panel.hidden = false;
    preview.scrollTop = 0;
    status.textContent = 'Preview ready for ' + label + '. Current text is unchanged.';
    if (restoring || document.activeElement === picker) replace.focus();
  }
  function apply(join) {
    if (!pending) return;
    if (input.value !== pending.current) {
      reset();
      status.textContent = 'Text changed. Open the preview again.';
      input.focus();
      return;
    }
    const old = input.value;
    const next = (join ? old + (old.endsWith('\n') ? '' : '\n') : '') + pending.text;
    if (next.length > limit) {
      status.textContent = 'Combined text is too long. Shorten the current text or replace it.';
      return;
    }
    if (next !== old) previous = old;
    reset();
    input.value = next;
    input.dispatchEvent(new Event('input', {bubbles: true}));
    status.textContent = next === old ? 'Text unchanged.' : label + ' updated. Run again to refresh results.';
    input.focus();
    const at = join ? old.length : 0;
    input.setSelectionRange(at, at);
  }
  function invalidate() {
    if (!panel.hidden) status.textContent = 'Preview closed. Your edits are preserved.';
    reset();
  }
  input.addEventListener('input', invalidate);
  input.form.addEventListener('click', event => {
    if (event.target.closest('.actions .secondary, .ds-restore button')) invalidate();
  }, true);
  window.addEventListener('pagehide', () => { previous = undefined; reset(); });
  reset();

  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    reset();
    const token = ticket;
    const start = input.value;
    try {
      if (file.size > limit) throw new Error('Choose a file up to 1 MiB.');
      const text = (await file.text()).replace(/\r\n?/g, '\n');
      if (ticket !== token || input.value !== start) return;
      if (!text.trim()) throw new Error('The file has no text.');
      if (text.includes('\0')) throw new Error('Choose a plain UTF-8 text file.');
      show(text, file.name);
    } catch (error) {
      if (ticket === token) status.textContent = error.message || 'Unable to open this file.';
    }
  });
}
