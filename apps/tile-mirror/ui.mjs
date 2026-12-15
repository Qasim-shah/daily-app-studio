import { csv } from './common.mjs';

export const element = (tag, parent, options = {}) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  parent.append(node);
  return node;
};

export function save(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = element('a', document.body, { href: url, download: name });
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mount({ title, description, action, fields, sample, solve, slug }) {
  const main = document.querySelector('main');
  const header = element('header', main);
  element('h1', header, { text: title });
  element('p', header, { text: description, class: 'lead' });

  const workspace = element('div', main, { class: 'workspace' });
  const form = element('form', workspace, { class: 'panel', 'aria-label': 'Inputs', novalidate: '' });
  const body = element('div', form, { class: 'fields' });
  const inputs = new Map();
  const status = element('p', form, { id: 'form-status', role: 'status', class: 'form-status' });

  for (const field of fields) {
    const { id, label, kind = 'text', help, file, options, wide } = field;
    const group = element('div', body, { class: 'field' + (kind === 'area' || wide ? ' wide' : '') });
    element('label', group, { for: id, text: label });
    const attrs = { id, name: id };
    if (help) {
      attrs['aria-describedby'] = id + '-help';
      element('p', group, { id: id + '-help', class: 'help', text: help });
    }
    let input;
    if (kind === 'area') {
      input = element('textarea', group, { ...attrs, rows: field.rows || 5, spellcheck: 'false' });
    } else if (kind === 'files') {
      input = element('input', group, { ...attrs, type: 'file', multiple: '', class: 'batch-picker', ...(field.types ? { accept: field.types } : {}) });
    } else if (options) {
      input = element('select', group, attrs);
      for (const [value, text] of options) element('option', input, { value, text });
    } else {
      input = element('input', group, { ...attrs, type: kind });
    }
    input.value = field.initial ?? '';
    inputs.set(id, input);
    if (file) {
      const fileLabel = element('label', group, { class: 'file-label', for: id + '-file', text: 'Open ' + label.toLowerCase() + ' from file' });
      const picker = element('input', fileLabel, { id: id + '-file', type: 'file', accept: file, 'aria-label': 'Open ' + label.toLowerCase() + ' from file' });
      picker.addEventListener('change', async () => {
        try {
          const selected = picker.files[0];
          if (!selected) return;
          if (selected.size > 1_048_576) throw new Error('Choose a file up to 1 MiB.');
          input.value = await selected.text();
          invalidate();
          status.textContent = 'Loaded ' + selected.name + '.';
        } catch (error) {
          status.textContent = error.message;
        } finally {
          picker.value = '';
        }
      });
    }
  }

  const actions = element('div', form, { class: 'actions' });
  const run = element('button', actions, { type: 'submit', class: 'primary', text: action });
  const example = element('button', actions, { type: 'button', class: 'secondary', text: 'Load example' });
  example.addEventListener('click', () => {
    for (const [name, value] of Object.entries(sample)) {
      const input = inputs.get(name);
      if (input.type === 'file') {
        const transfer = new DataTransfer();
        for (const [filename, content] of value) {
          if (typeof content === 'string') transfer.items.add(new File([content], filename));
          else {
            const bytes = Uint8Array.from(atob(content.base64), byte => byte.charCodeAt(0));
            transfer.items.add(new File([bytes], filename, { type: content.type }));
          }
        }
        input.files = transfer.files;
      } else input.value = value;
    }
    invalidate();
    status.textContent = 'Example loaded.';
    run.focus();
  });

  const output = element('section', workspace, { class: 'results panel', 'aria-labelledby': 'results-title' });
  const resultsTitle = element('h2', output, { id: 'results-title', text: 'Results', tabindex: '-1' });
  const summary = element('p', output, { id: 'summary', class: 'summary', role: 'status', text: 'Enter your inputs or load the example.' });
  const detail = element('div', output);
  function invalidate() {
    detail.replaceChildren();
    output.classList.remove('error');
    summary.textContent = 'Run again to see results for these inputs.';
    status.textContent = '';
  }
  form.addEventListener('input',invalidate);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (run.disabled) return;
    run.disabled = true;
    detail.dispatchEvent(new Event('studio-reset'));
    detail.replaceChildren();
    output.classList.remove('error');
    status.textContent = '';

    try {
      const values = {};
      for (const [key, input] of inputs) {
        if (input.type === 'file') values[key] = Array.from(input.files);
        else {
          if (input.value.length > 1_048_576) throw new Error('Each input can contain up to 1 MiB of text.');
          values[key] = input.value;
        }
      }
      const result = await solve(values);
      summary.textContent = result.summary;
      if (result.note) element('p', detail, { class: 'help', text: result.note });
      if (result.columns && result.rows.length) {
        const scroll = element('div', detail, { class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': 'Results table' });
        const table = element('table', scroll, { 'aria-label': 'Results' });
        const heading = element('tr', element('thead', table));
        for (const label of result.columns) element('th', heading, { scope: 'col', text: label });
        const tbody = element('tbody', table);
        for (const row of result.rows.slice(0, 200)) {
          const tr = element('tr', tbody);
          for (const cell of row) element('td', tr, { text: String(cell ?? '') });
        }
        if (result.rows.length > 200) element('p', detail, { class: 'help', text: 'Showing the first 200 rows. The download includes all rows.' });
      }
      if (result.preview) {
        element('pre', detail, { class: 'preview', text: result.preview.slice(0, 6000), tabindex: '0', 'aria-label': 'Output preview' });
        if (result.preview.length > 6000) element('p', detail, { class: 'help', text: 'The download includes the complete output.' });
      }
      const artifact = result.artifact || (result.columns && result.rows.length ? {
        extension: 'csv', body: csv([result.columns, ...result.rows]), type: 'text/csv;charset=utf-8'
      } : null);
      if (artifact) {
        const download = element('button', detail, { type: 'button', class: 'secondary download', text: 'Download ' + artifact.extension.toUpperCase() });
        download.addEventListener('click', () => save(slug + '.' + artifact.extension, artifact.body, artifact.type));
      }
    } catch (error) {
      output.classList.add('error');
      summary.textContent = error.message;
    } finally {
      run.disabled = false;
    }
    resultsTitle.focus();
  });
}
