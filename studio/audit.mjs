import { mount as mountReport } from './planboard.mjs';

const labels = {
  'alt-inventory': 'Image review tasks',
  'anchor-ledger': 'Fragment repairs',
  'form-labels': 'Label associations',
  'outline-check': 'Section hierarchy',
  'focus-order-review': 'Compare tab order',
  'table-access': 'Cell and header issues'
};

function walkthrough(panel, result) {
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
  const facts = document.createElement('dl');
  const controls = document.createElement('div');
  section.append(facts,controls);
  let index = 0;
  const reviewed = new Set();
  function button(name, act) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'secondary';
    el.textContent = name;
    el.onclick = () => { act(); render(); };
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
  const hint = document.createElement('p');
  hint.className = 'help';
  hint.textContent = 'Progress lasts until you rerun or leave. Search and exports below use the report independently.';
  section.append(hint);
  function render() {
    const row = result.rows[index];
    const done = reviewed.has(index);
    toggle.textContent = done ? 'Undo review' : 'Mark reviewed';
    status.textContent = 'Item '+(index+1)+' of '+count+' · '+reviewed.size+' reviewed · '+row.at(-1);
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
  let pending;
  mountReport({...app,fields,solve(values) {
    pending = null;
    const result = app.solve(values);
    if (values.report === 'actions') pending = result;
    return result;
  }},csv);
  const form = document.querySelector('main form');
  const report = form.elements.report;
  const filter = form.elements.filter || form.elements.show;
  if (filter) {
    const sync = () => { filter.closest('.field').hidden = report.value === 'actions'; };
    form.addEventListener('input',sync);
    form.addEventListener('click',sync);
    form.addEventListener('submit',sync);
  }
  form.addEventListener('submit',()=>{
    const panel = document.querySelector('.results .planning');
    if (pending && panel) walkthrough(panel,pending);
    pending = null;
  });
}
