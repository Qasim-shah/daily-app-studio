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

// The file input remains the source of truth. Only remove files from this
// selection and keep the last list available for a single undo.
function fileReview(input) {
  const details = add(input.parentElement, 'details', '', 'file-review');
  const summary = add(details, 'summary');
  const list = add(details, 'ol');
  const undo = add(details, 'button', 'Undo removal', 'secondary');
  undo.type = 'button';
  let prior, expected;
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

export function session(form, status, example, inputs, detail, summary, keepSession) {
  const lists = [...inputs.values()].filter(el => el.type === 'file').map(fileReview);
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
