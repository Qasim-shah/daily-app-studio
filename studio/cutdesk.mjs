import {mount as mountTable} from './datadesk.mjs';

function node(parent, tag, text, cls) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (cls) el.className = cls;
  parent.append(el);
  return el;
}

function review(parent, entries, source) {
  const flagged = entries.filter(item => item.warning);
  const top = node(parent,'div',null,'cut-head');
  const count = node(top,'strong');
  const filter = node(top,'button','Flagged only ('+flagged.length+')','secondary');
  filter.hidden = !flagged.length || flagged.length===entries.length;
  filter.type = 'button';
  filter.setAttribute('aria-pressed','false');
  const content = node(parent,'div',null,'cut-content');
  content.setAttribute('role','status');
  content.setAttribute('aria-atomic','true');
  const stamp = node(content,'strong');
  const copy = node(content,'p');
  const detail = node(content,'p',null,'cut-meta');
  const warning = node(content,'p',null,'cut-flag');
  const slider = node(parent,'input');
  slider.type = 'range';
  slider.min = '1';
  slider.step = '1';
  slider.setAttribute('aria-label','Review position');
  const actions = node(parent,'div',null,'cut-actions');
  const back = node(actions,'button','Previous','secondary');
  const next = node(actions,'button','Next','secondary');
  const jump = node(actions,'button','Select source cue','primary');
  for (const button of [back,next,jump]) button.type='button';

  // Offsets refer to the textarea snapshot, including leading blank lines.
  const ranges = [];
  if (source) {
    const raw = source.value;
    let start = raw.length-raw.trimStart().length;
    for (const separator of raw.matchAll(/\n[ \t]*\n+/g)) {
      if (separator.index<start) continue;
      ranges.push([start,separator.index]);
      start = separator.index + separator[0].length;
    }
    if (start < raw.trimEnd().length) ranges.push([start,raw.trimEnd().length]);
  }
  let items = entries;
  let index = 0;
  function draw() {
    const item = items[index];
    const position = (index+1)+' of '+items.length;
    count.textContent = (items===entries?'Review ':'Flagged ')+position;
    stamp.textContent = item.title;
    copy.textContent = item.text;
    detail.textContent = item.detail || '';
    warning.textContent = item.warning || '';
    slider.max = String(items.length);
    slider.value = String(index+1);
    slider.setAttribute('aria-valuetext',position+' · '+item.title);
    slider.hidden = items.length < 2;
    back.disabled = !index;
    next.disabled = index===items.length-1;
    back.hidden = next.hidden = items.length<2;
    jump.hidden = !ranges[item.block];
    actions.hidden = jump.hidden && back.hidden;
    copy.scrollTop=0;
  }
  filter.onclick = ()=>{
    const item = items[index];
    items = items===entries ? flagged : entries;
    index = Math.max(0,items.indexOf(item));
    filter.setAttribute('aria-pressed',String(items===flagged));
    draw();
  };
  jump.onclick = ()=>{
    const range = ranges[items[index].block];
    if (!range) return;
    source.focus();
    source.setSelectionRange(...range);
    source.scrollIntoView({block:'center'});
  };
  slider.oninput = ()=>{index = Number(slider.value)-1; draw();};
  back.onclick = ()=>{if(index>0) index--; draw();};
  next.onclick = ()=>{if(index+1<items.length) index++; draw();};
  draw();
}

export function mount(app,csv) {
  let entries, snapshot;
  mountTable({...app, solve(values) {
    entries = snapshot = null;
    const result = app.solve(values);
    entries = result.review;
    snapshot = values;
    return result;
  }},csv);
  const form = document.querySelector('.workspace form');
  const box = document.createElement('section');
  box.className = 'cut-review';
  box.setAttribute('aria-label','Review results');
  box.hidden = true;
  document.querySelector('#summary').after(box);
  form.addEventListener('submit',()=>{
    box.replaceChildren();
    box.hidden = !entries?.length || Boolean(document.querySelector('.results.error'));
    if (!box.hidden) review(box,entries,entries.some(item=>item.block!=null) ? document.getElementById('input') : null);
  });
  function check() {
    box.hidden = !entries?.length || Object.entries(snapshot).some(([id,value]) => document.getElementById(id).value!==value);
  }
  form.addEventListener('input',check);
  form.querySelector('.actions .secondary').addEventListener('click',check);
}
