import { mount as mountReport } from './planboard.mjs';

const labels = {
  'alt-inventory': 'Image review tasks',
  'anchor-ledger': 'Fragment repairs',
  'form-labels': 'Label associations',
  'outline-check': 'Section hierarchy',
  'focus-order-review': 'Compare tab order',
  'table-access': 'Cell and header issues'
};

function walkthrough(panel, result, state, exportRows) {
  const count = result.rows.length;
  const section = document.createElement('section');
  section.className = 'audit';
  section.setAttribute('aria-label','Guided review');
  const status = document.createElement('p');
  status.setAttribute('role','status');
  section.append(status);
  panel.after(section);
  if (!count) {
    status.textContent = 'No review rows for this input. Check the rendered page as well.';
    return;
  }
  status.tabIndex = -1;
  const meter = document.createElement('progress');
  meter.setAttribute('aria-label','Findings reviewed');
  meter.max = count;
  section.append(meter);
  const facts = document.createElement('dl');
  const controls = document.createElement('div');
  section.append(facts,controls);
  let { index, reviewed } = state;
  function button(name, act) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'secondary';
    el.textContent = name;
    el.onclick = () => {
      if (section.hidden || !section.isConnected) return;
      act();
      render();
    };
    controls.append(el);
    return el;
  }
  const previous = button('Previous',()=>{ index = (index+count-1)%count; });
  const toggle = button('Mark reviewed',()=>{
    if (reviewed.has(index)) reviewed.delete(index);
    else reviewed.add(index);
  });
  const next = button('Next',()=>{ index = (index+1)%count; });
  previous.hidden = next.hidden = count === 1;
  const jump = button('Next unfinished',()=>{
    for (let offset=1; offset<count; offset++) {
      const candidate = (index+offset)%count;
      if (!reviewed.has(candidate)) {
        index = candidate;
        break;
      }
    }
    status.focus();
  });
  const download = button('Export remaining CSV',()=>{
    const open = result.rows.filter((_,i)=>!reviewed.has(i));
    if (open.length) exportRows([result.columns, ...open]);
  });
  download.classList.add('audit-export');
  const hint = document.createElement('p');
  hint.className = 'help';
  hint.textContent = 'This tab keeps your review when you rerun the same document. Running a different document starts over. The remaining CSV includes all unchecked findings, regardless of table filters.';
  section.append(hint);
  function render() {
    const row = result.rows[index];
    const done = reviewed.has(index);
    state.index = index;
    meter.value = reviewed.size;
    jump.disabled = count-reviewed.size <= (done ? 0 : 1);
    download.disabled = reviewed.size === count;
    toggle.textContent = done ? 'Undo review' : 'Mark reviewed';
    status.textContent = 'Item '+(index+1)+' of '+count+' · '+reviewed.size+' reviewed · '+(count-reviewed.size)+' remaining · '+row.at(-1);
    facts.replaceChildren();
    result.columns.slice(0,-1).forEach((label,i)=>{
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = label;
      value.textContent = String(row[i] ?? '') || '—';
      facts.append(term,value);
    });
  }
  render();
}

export function mount(app, csv) {
  const fields = [...app.fields, {
    id:'report', label:'Report', initial:'standard',
    options:[['standard','Original report'],['actions',labels[app.slug]]],
    help:'Choose the second view for a guided review of the full input.'
  }];
  // Reuse only the most recent review, never a row number from a different source.
  let pending, state;
  function exportRows(rows) {
    const link = document.createElement('a');
    link.download = app.slug+'-remaining.csv';
    link.href = URL.createObjectURL(new Blob([csv(rows)],{type:'text/csv;charset=utf-8'}));
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  mountReport({...app,fields,solve(values) {
    pending = null;
    const result = app.solve(values);
    const source = values.markup ?? values.source;
    if (state && state.source !== source) state = null;
    if (values.report === 'actions') {
      state ??= {source, index:0, reviewed:new Set()};
      pending = result;
    }
    return result;
  }},csv);
  const form = document.querySelector('main form');
  const report = form.elements.report;
  const source = form.elements.markup ?? form.elements.source;
  function checkSource() {
    const view = document.querySelector('.results .audit');
    if (view) view.hidden = report.value !== 'actions' || source.value !== state?.source;
  }
  form.addEventListener('input',checkSource);
  form.addEventListener('change',checkSource);
  form.querySelector('.actions .secondary').addEventListener('click',checkSource);
  const filter = form.elements.filter || form.elements.show;
  if (filter) {
    const sync = () => { filter.closest('.field').hidden = report.value === 'actions'; };
    form.addEventListener('input',sync);
    form.addEventListener('click',sync);
    form.addEventListener('submit',sync);
  }
  form.addEventListener('submit',()=>{
    const panel = document.querySelector('.results .planning');
    if (pending && panel) walkthrough(panel,pending,state,exportRows);
    pending = null;
  });
}
