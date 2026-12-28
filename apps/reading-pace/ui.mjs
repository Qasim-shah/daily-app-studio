import { trackResult } from '../../studio/current-result.mjs';
import { labelRecords, showPlan } from '../../studio/study.mjs';
import { csv } from './common.mjs';

const element = (tag, parent, options = {}) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(options)) {
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value);
  }
  parent.append(node);
  return node;
};

function save(name, body, type) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const link = element('a', document.body, { href: url, download: name });
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function readingSchedule(parent, {columns, rows}, values) {
  const controls = element('section', parent, {class:'reader', 'aria-label':'Reading schedule'});
  const label = element('label', controls, {text:'Check a date'});
  const date = element('input', label, {type:'date', class:'reader-day', min:values.start, max:values.finish > rows.at(-1)[0] ? values.finish : rows.at(-1)[0]});
  date.value = rows[0][0];
  const find = element('button', controls, {text:'Find day', type:'button', class:'primary'});
  const target = element('p', controls, {class:'reader-target', role:'status'});
  const nav = element('div', parent, {class:'reader-nav'});
  const back = element('button', nav, {type:'button', class:'secondary', text:'Previous 14'});
  const next = element('button', nav, {type:'button', class:'secondary', text:'Next 14'});
  const count = element('p', parent, {role:'status', class:'help'});
  const scroll = element('div', parent, {class:'table-scroll', tabindex:'0', role:'region', 'aria-label':'Reading days'});
  const table = element('table', scroll, {'aria-label':'Results'});
  const heading = element('tr', element('thead', table));
  for (const text of columns) element('th', heading, {scope:'col', text});
  const body = element('tbody', table);
  const size = 14;
  let start = 0;
  const totalThrough = index => rows.slice(0,index+1).reduce((n,r)=>n+r[2],Number(values.completed));
  function render(index, moveFocus) {
    start = Math.floor(index / size) * size;
    const end = Math.min(start + size, rows.length);
    const [day, pages] = rows[index];
    const previous = totalThrough(index-1);
    const dayOff = date.value !== day;
    target.textContent = (dayOff ? 'Day off. '+(previous ? 'Through page '+previous+'. ' : '')+'Next reading on ' : 'Reading on ') +
      day+' · '+(rows[index][2]===1?'page ':'pages ')+pages+'. '+totalThrough(index)+' of '+values.total+' pages planned by then.';
    count.textContent = 'Reading days '+(start+1)+'–'+end+' of '+rows.length+'. The CSV includes the whole plan.';
    nav.hidden = rows.length <= size;
    back.disabled = start === 0;
    next.disabled = end === rows.length;
    body.replaceChildren();
    let selected;
    for (let i=start; i<end; i++) {
      const row = element('tr', body);
      for (const cell of rows[i]) element('td',row,{text:String(cell??'')});
      if (i===index) {
        row.setAttribute('aria-current','date');
        row.tabIndex = -1;
        selected = row;
      }
    }
    labelRecords(table);
    if (moveFocus) selected.focus();
  }
  function locate() {
    if (!date.value || !date.validity.valid) {
      target.textContent = 'Choose a date from '+date.min+' through '+date.max+'.';
      date.setAttribute('aria-invalid','true');
      date.focus();
      return;
    }
    date.removeAttribute('aria-invalid');
    const index = rows.findIndex(row=>row[0]>=date.value);
    if (index<0) {
      render(rows.length-1,true);
      target.textContent = 'Plan complete by this date. Last reading on '+rows.at(-1)[0]+'.';
      return;
    }
    render(index,true);
  }
  function step(offset) {
    const index = start + offset;
    if (index<0 || index>=rows.length) return;
    date.value = rows[index][0];
    date.removeAttribute('aria-invalid');
    render(index,true);
  }
  date.addEventListener('keydown',event=>{
    if (event.key==='Enter' && !event.isComposing) { event.preventDefault(); locate(); }
  });
  find.onclick = locate;
  back.onclick = () => step(-size);
  next.onclick = () => step(size);
  render(0,false);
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
      input = element('input', group, { ...attrs, type: 'file', multiple: '', class: 'batch-picker' });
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
        for (const [filename, content] of value) transfer.items.add(new File([content], filename));
        input.files = transfer.files;
      } else input.value = value;
    }
    status.textContent = 'Example loaded.';
    run.focus();
  });

  const output = element('section', workspace, { class: 'results panel', 'aria-labelledby': 'results-title' });
  const resultsTitle = element('h2', output, { id: 'results-title', text: 'Results', tabindex: '-1' });
  const summary = element('p', output, { id: 'summary', class: 'summary', role: 'status', text: 'Enter your inputs or load the example.' });
  const detail = element('div', output);
  const remember = trackResult(form, inputs, example, run, summary, detail);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (run.disabled) return;
    run.disabled = true;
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
      if (result.plan) showPlan(detail, result.plan);
      if (result.note) element('p', detail, { class: 'help', text: result.note });
      if (result.swatches) {
        const palette = element('ul', detail, { class: 'swatches', 'aria-label': 'Palette' });
        for (const [label, color] of result.swatches) {
          const item = element('li', palette);
          const chip = element('span', item, { class: 'chip', 'aria-hidden': 'true' });
          chip.style.backgroundColor = color;
          element('span', item, { text: label + ' ' + color });
        }
      }
      if (result.columns && result.rows.length) {
        readingSchedule(detail, result, values);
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
      remember(values);
    } catch (error) {
      output.classList.add('error');
      summary.textContent = error.message;
    } finally {
      run.disabled = false;
    }
    resultsTitle.focus();
  });
}
