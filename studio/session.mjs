import { manageReads, worklist } from './worklist.mjs';
import { labelRecords } from './study.mjs';

const bytes = value => value.toLocaleString('en-US') + ' bytes';
function add(parent, tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  parent.append(node);
  return node;
}

// The file input remains the source of truth. Remove files from this
// selection by default. Batch tools can also opt in to additions and moves.
function fileReview(input, limit) {
  const details = add(input.parentElement, 'details', '', 'file-review');
  const summary = add(details, 'summary');
  const list = add(details, 'ol');
  const undo = add(details, 'button', 'Undo removal', 'secondary');
  undo.type = 'button';
  let prior, expected;
  if (limit) return batchReview(input, details, summary, list, undo, limit);
  function select(files) {
    try {
      const transfer = new DataTransfer();
      for (const file of files) transfer.items.add(file);
      input.files = transfer.files;
    } catch {
      add(details, 'p', 'Use the file chooser to change this selection.', 'help');
      return false;
    }
    input.dispatchEvent(new Event('input', {bubbles:true}));
    return true;
  }
  function refresh() {
    const files = Array.from(input.files);
    if (!expected || files.length !== expected.length || files.some((file,i) => file !== expected[i])) prior = null;
    undo.hidden = !prior;
    details.hidden = !files.length && !prior;
    summary.textContent = files.length+' selected · '+bytes(files.reduce((sum,file) => sum+file.size,0));
    list.replaceChildren();
    for (const [i,file] of files.entries()) {
      const item = add(list, 'li');
      add(item, 'span', file.name+' · '+bytes(file.size));
      const remove = add(item, 'button', 'Remove', 'secondary');
      remove.type = 'button';
      remove.setAttribute('aria-label','Remove file '+(i+1)+' — '+file.name);
      remove.onclick = () => {
        prior = files;
        expected = files.filter((_,index) => index !== i);
        if (select(expected)) undo.focus();
      };
    }
  }
  undo.onclick = () => {
    if (prior && select(prior)) summary.focus();
  };
  refresh();
  return refresh;
}

// Keep file identity and order. Equal names can refer to different files.
function batchReview(input, details, summary, list, undo, limit) {
  const picker = add(document.body, 'input', '', 'append-picker');
  picker.type = 'file';
  picker.multiple = true;
  picker.accept = input.accept;
  picker.hidden = true;
  picker.setAttribute('aria-label', 'Choose more files');
  const append = add(details, 'button', 'Add files', 'secondary add-files');
  append.type = 'button';
  append.onclick = () => picker.click();
  undo.classList.add('undo-files');
  undo.textContent = 'Undo last change';
  const message = add(details, 'p', '', 'help batch-message');
  message.setAttribute('role', 'status');
  let previous, expected;
  const files = () => Array.from(input.files);
  const same = (a, b) => b && a.length === b.length && a.every((file, i) => file === b[i]);

  function replace(next, notice, restoring = false) {
    const prior = files();
    try {
      const selection = new DataTransfer();
      for (const file of next) selection.items.add(file);
      if (!same(Array.from(selection.files), next)) throw Error();
      input.files = selection.files;
    } catch {
      message.textContent = 'Selection unchanged. Use the main file chooser to replace it.';
      return false;
    }
    previous = restoring ? null : prior;
    expected = next;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    message.textContent = notice;
    return true;
  }

  picker.oninput = event => event.stopPropagation();
  picker.onchange = event => {
    event.stopPropagation();
    const more = Array.from(picker.files);
    picker.value = '';
    if (!more.length) return;
    const next = files().concat(more);
    if (next.length > limit) {
      message.textContent = 'Selection unchanged. This tool has a limit of '+limit+' files.';
      return;
    }
    if (replace(next, 'Added '+more.length+'. Total selected: '+next.length+'.')) undo.focus();
  };
  undo.onclick = () => {
    if (previous && same(files(), expected) && replace(previous, 'Previous selection restored.', true)) summary.focus();
  };
  function render() {
    const selected = files();
    if (!same(selected, expected)) {
      previous = expected = null;
      message.textContent = '';
    }
    details.hidden = !selected.length && !previous;
    undo.hidden = !previous;
    summary.textContent = selected.length+' of '+limit+' selected · '+bytes(selected.reduce((sum,f) => sum+f.size,0))+' · Edit list';
    list.replaceChildren();
    selected.forEach((file, i) => {
      const row = add(list, 'li');
      add(row, 'span', (i+1)+'. '+file.name+' · '+bytes(file.size));
      const actions = add(row, 'div', '', 'batch-moves');
      for (const [label, step] of [['Up',-1],['Down',1],['Remove',0]]) {
        const button = add(actions, 'button', label, 'secondary move-'+label.toLowerCase());
        button.type = 'button';
        button.setAttribute('aria-label', label+' file '+(i+1)+' — '+file.name);
        const target = i+step;
        button.disabled = target < 0 || target >= selected.length;
        button.onclick = () => {
          if (!same(files(), selected)) return render();
          const next = selected.slice();
          next.splice(i,1);
          if (!step) {
            if (replace(next, 'Removed '+file.name+'.')) undo.focus();
            return;
          }
          next.splice(target,0,file);
          if (!replace(next, 'Moved '+file.name+' to position '+(target+1)+'.')) return;
          const current = list.children[target];
          const repeat = current.querySelector('.move-'+label.toLowerCase());
          (repeat.disabled ? current.querySelector('button:enabled') : repeat).focus();
        };
      }
    });
  }
  render();
  return render;
}

export function session(form, status, example, inputs, detail, summary, keepSession, limit) {
  const lists = [...inputs.values()].filter(el => el.type === 'file').map(input => fileReview(input, limit));
  let revision = 0;
  function change(){
    revision++;
    for (const update of lists) update();
    // Preserve an active recorder or markup session until the next explicit run.
    if (!keepSession && detail.hasChildNodes()) {
      detail.dispatchEvent(new Event('studio-reset'));
      detail.replaceChildren();
      summary.textContent = 'Inputs changed. Run again to update the result.';
    }
  }
  manageReads(form, status, example, inputs);
  form.addEventListener('input', change);
  example.addEventListener('click', change);
  return () => {
    const ticket = revision;
    summary.textContent = 'Processing locally…';
    return () => {
      if (ticket === revision) return true;
      summary.textContent = 'Inputs changed while processing. Run again to use the new selection.';
      return false;
    };
  };
}

export function report(parent, result, profile, values, exportRows) {
  const files = Object.values(values).filter(Array.isArray).flat();
  const original = files.reduce((total, file) => total+file.size, 0);
  const artifact = result.artifact;
  if (artifact) {
    const size = new Blob([artifact.body]).size;
    const info = add(parent, 'div', '', 'transfer-info');
    if (files.length) add(info, 'span', 'Input · '+bytes(original));
    add(info, 'strong', artifact.extension.toUpperCase()+' · '+bytes(size));
    if (original) {
      const diff = size-original;
      add(info,'span',diff ? bytes(Math.abs(diff))+(diff<0?' smaller':' larger') : 'Same size');
    }
  }
  if (!result.columns || !result.rows?.length) return;
  if (result.rows.length > 1) {
    worklist(parent, result, profile, exportRows);
    return;
  }
  add(parent,'h3',profile.title);
  const region = add(parent, 'div', '', 'table-scroll');
  region.tabIndex = 0;
  region.setAttribute('role','region');
  region.setAttribute('aria-label','Results table');
  const table = add(region,'table');
  table.setAttribute('aria-label','Results');
  const head = table.createTHead().insertRow();
  const row = table.createTBody().insertRow();
  result.columns.forEach((title,index) => {
    add(head,'th',title).scope='col';
    row.insertCell().textContent = result.rows[0][index] ?? '';
  });
  labelRecords(table);
  const save = add(parent, 'button', 'Export row as CSV', 'secondary row-export');
  save.type = 'button';
  save.addEventListener('click', () => exportRows([result.columns, ...result.rows]));
}
