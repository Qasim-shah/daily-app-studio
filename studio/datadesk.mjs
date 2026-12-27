import {labelRecords} from './study.mjs';

// Keep the original result immutable. Only materialize one page of table cells.
function grid(parent, {columns, rows}, slug, csv) {
  const toolbar = element('div', parent, {class:'data-controls'});
  const search = element('input', element('label', toolbar, {text:'Search all rows'}), {type:'search', placeholder:'Find a value', autocomplete:'off'});
  const field = element('select', element('label', toolbar, {text:'Look in'}));
  element('option',field,{value:'', text:'All columns'});
  columns.forEach((text,i) => element('option',field,{value:i,text:text || 'Column '+(i+1)}));
  const mode = element('select',element('label',toolbar,{text:'Match rule'}));
  for (const [value,text] of [['contains','Contains'],['exact','Equals'],['exclude','Does not contain'],['empty','Is blank']]) {
    element('option',mode,{value,text});
  }
  const sort = element('select',element('label',toolbar,{text:'Sort by'}));
  element('option',sort,{value:'',text:'Original order'});
  columns.forEach((text,i)=>element('option',sort,{value:i,text:text || 'Column '+(i+1)}));
  const direction = element('select',element('label',toolbar,{text:'Direction'}));
  element('option',direction,{value:'asc',text:'Ascending'});
  element('option',direction,{value:'desc',text:'Descending'});
  direction.disabled = true;
  const help = element('p',parent,{class:'help data-help',text:'Matching ignores case. Blank finds empty cells in the chosen column or any column. View CSV includes all matching pages in the order shown. The full download keeps its original order.'});
  help.id = 'data-help';
  mode.setAttribute('aria-describedby',help.id);
  const actions = element('div',parent,{class:'data-navigation'});
  function button(text, handler) {
    const button = element('button',actions,{type:'button',class:'secondary',text});
    button.addEventListener('click',handler);
    return button;
  }
  const clear = button('Reset view',()=>{
    search.value='';
    field.value=sort.value='';
    mode.value='contains';
    direction.value='asc';
    filter();
    search.focus();
  });
  const subset = button('Export view as CSV',()=>{
    if (!subset.disabled && matches.length) {
      save(slug+'-matches.csv',csv([columns,...matches]),'text/csv;charset=utf-8');
    }
  });
  subset.classList.add('data-subset');
  const status = element('p',parent,{class:'data-status',role:'status'});
  const scroll = element('div',parent,{class:'table-scroll',role:'region',tabindex:'0','aria-label':'Results table'});
  const table = element('table',scroll,{'aria-label':'Results'});
  const heading = element('tr',element('thead',table));
  for(const text of columns) element('th',heading,{scope:'col',text});
  const body = element('tbody',table);
  const nav = element('div',parent,{class:'data-navigation'});
  const previous = button('Previous page',()=>{page--; render(); scroll.focus();});
  const next = button('Next page',()=>{page++; render(); scroll.focus();});
  nav.append(previous,next);
  const size = 30;
  let page = 0, matches = rows;
  function render() {
    const start = page*size, end = Math.min(start+size,matches.length);
    const filtered = mode.value==='empty' || Boolean(search.value.trim());
    const ordered = sort.value!=='';
    const order = ordered ? ' · '+sort.selectedOptions[0].textContent+' '+direction.selectedOptions[0].textContent.toLowerCase() : '';
    for(const [index,cell] of Array.from(heading.cells).entries()) {
      if(ordered && index===Number(sort.value)) cell.setAttribute('aria-sort',direction.value==='asc'?'ascending':'descending');
      else cell.removeAttribute('aria-sort');
    }
    scroll.hidden = !matches.length;
    clear.hidden = !filtered && !field.value && !ordered && mode.value==='contains';
    subset.hidden = (!filtered && !ordered) || !matches.length;
    actions.hidden = clear.hidden && subset.hidden;
    nav.hidden = matches.length<=size;
    previous.disabled = page===0;
    next.disabled = end>=matches.length;
    status.textContent = matches.length
      ? 'Rows '+(start+1)+'–'+end+' of '+matches.length+(filtered?' matches · '+rows.length+' total':'')+order
      : 'No matches. Change the search or reset the view.';
    const fragment = document.createDocumentFragment();
    for(const row of matches.slice(start,end)){
      const line = element('tr',fragment);
      for(const value of row) element('td',line,{text:String(value??'')});
    }
    body.replaceChildren(fragment);
    labelRecords(table);
    scroll.scrollTop = 0;
  }
  const collator = new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
  function filter(){
    const blank = mode.value==='empty';
    search.disabled = blank;
    direction.disabled = !sort.value;
    if (direction.disabled) direction.value='asc';
    const query = search.value.trim().toLocaleLowerCase();
    const test = value => {
      const text = String(value??'').trim().toLocaleLowerCase();
      if (blank) return !text;
      return mode.value==='exact' ? text===query : text.includes(query);
    };
    matches = !blank && !query ? rows : rows.filter(row=>{
      const found = field.value==='' ? row.some(test) : test(row[Number(field.value)]);
      return mode.value==='exclude' ? !found : found;
    });
    if (sort.value!=='') {
      // Compare decimals numerically only for wholly numeric columns. Keep
      // large IDs as strings, preserve ties and leave blanks at the end.
      const index = Number(sort.value);
      const value = row => String(row[index]??'').trim();
      const numeric = matches.every(row=>{
        const text = value(row);
        return !text || (/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text) && text.replace(/\D/g,'').length<=15);
      });
      const sign = direction.value==='asc' ? 1 : -1;
      matches = matches.slice().sort((a,b)=>{
        const x = value(a), y = value(b);
        if (!x || !y) return Number(!x)-Number(!y);
        return sign * (numeric ? Number(x)-Number(y) : collator.compare(x,y));
      });
    }
    page=0;
    render();
  }
  search.addEventListener('input',filter);
  for (const control of [field,mode,sort,direction]) control.addEventListener('change',filter);
  render();
}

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

export function mount({ title, description, action, fields, sample, solve, slug }, csv) {
  const main = document.querySelector('main');
  const header = element('header', main);
  element('h1', header, { text: title });
  element('p', header, { text: description, class: 'lead' });

  const workspace = element('div', main, { class: 'workspace' });
  const form = element('form', workspace, { class: 'panel', 'aria-label': 'Inputs', novalidate: '' });
  const body = element('div', form, { class: 'fields' });
  const inputs = new Map();
  const pending = new Map();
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
    } else if (options) {
      input = element('select', group, attrs);
      for (const [value, text] of options) element('option', input, { value, text });
    } else {
      input = element('input', group, { ...attrs, type: kind });
    }
    input.value = field.initial ?? '';
    inputs.set(id, input);
    input.addEventListener('input', () => pending.delete(id));
    if (file) {
      const fileLabel = element('label', group, { class: 'file-label', for: id + '-file', text: 'Open ' + label.toLowerCase() + ' from file' });
      const picker = element('input', fileLabel, { id: id + '-file', type: 'file', accept: file, 'aria-label': 'Open ' + label.toLowerCase() + ' from file' });
      picker.addEventListener('change', async () => {
        const token = Symbol();
        pending.set(id, token);
        try {
          const selected = picker.files[0];
          if (!selected) return;
          if (selected.size > 1_048_576) throw new Error('Choose a file up to 1 MiB.');
          const initial = input.value;
          const text = await selected.text();
          if (pending.get(id) !== token || input.value !== initial) return;
          input.value = text;
          input.dispatchEvent(new Event('input',{bubbles:true}));
          status.textContent = 'Loaded ' + selected.name + '.';
        } catch (error) {
          if (pending.get(id) === token) status.textContent = error.message;
        } finally {
          if (pending.get(id) === token) pending.delete(id);
          picker.value = '';
        }
      });
    }
  }

  const actions = element('div',form,{class:'actions'});
  const run = element('button',actions,{type:'submit',class:'primary',text:action});
  const example = element('button',actions,{type:'button',class:'secondary',text:'Load example'});
  const output = element('section',workspace,{class:'results panel','aria-labelledby':'results-title'});
  const resultsTitle = element('h2',output,{id:'results-title',text:'Results',tabindex:'-1'});
  const summary = element('p',output,{id:'summary',class:'summary',role:'status',text:'Enter your inputs or load the example.'});
  const detail = element('div',output);
  let previous;
  function invalidate(){
    if(!previous) return;
    const changed = [...inputs].some(([id,input])=>previous[id]!==input.value);
    for (const button of detail.querySelectorAll('.download,.data-subset')) button.disabled = changed;
  }
  form.addEventListener('input',invalidate);
  example.addEventListener('click',()=>{
    pending.clear();
    for(const [id,input] of inputs) input.value=sample[id]??fields.find(f=>f.id===id).initial??'';
    invalidate();
    status.textContent='Example loaded.';
    run.focus();
  });
  form.addEventListener('submit', event=>{
    event.preventDefault();
    if(pending.size){status.textContent='Wait for the file to finish loading.';return;}
    if(run.disabled) return;
    run.disabled=true;
    detail.replaceChildren();
    previous=null;
    output.classList.remove('error');
    status.textContent='';
    try {
      const values={};
      for(const [key,input] of inputs) {
        if(input.value.length>1_048_576) throw new Error('Each input can contain up to 1 MiB of text.');
        values[key]=input.value;
      }
      const result=solve(values);
      previous=values;
      summary.textContent=result.summary;
      if(result.note) element('p',detail,{class:'help',text:result.note});
      const populated = result.rows.length>0;
      if(populated) grid(detail,result,slug,csv);
      if(result.preview){
        element('pre',detail,{class:'preview',text:result.preview.slice(0,6000),tabindex:'0','aria-label':'Output preview'});
        if(result.preview.length>6000) element('p',detail,{class:'help',text:'The full download includes all rows.'});
      }
      if(populated||result.artifact) {
        const ext=result.artifact?.extension||'csv';
        const download=element('button',detail,{type:'button',class:'secondary download',text:'Download full '+ext.toUpperCase()});
        download.addEventListener('click',()=>{
          const artifact=result.artifact??{body:csv([result.columns,...result.rows]),type:'text/csv;charset=utf-8'};
          save(slug+'.'+ext,artifact.body,artifact.type);
        });
        if(populated) element('p',detail,{class:'help',text:'Full downloads include every output row. Table view and print use the current page.'});
      }
    } catch(error) {
      detail.replaceChildren();
      output.classList.add('error');
      summary.textContent=error.message;
    } finally {
      run.disabled=false;
    }
    resultsTitle.focus();
  });
}
