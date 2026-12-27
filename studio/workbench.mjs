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

  let active;
  example.addEventListener('click',()=>{
    pending.clear();
    for(const [id,input] of inputs)input.value=sample[id]??'';
    status.textContent='Example loaded.';
    run.focus();
  });
  function download(name,rows) {
    save(name+'.csv',csv(rows),'text/csv;charset=utf-8');
  }
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(run.disabled)return;
    if(pending.size){status.textContent='Wait for the file to finish loading.';return;}
    run.disabled=true;
    status.textContent='';
    output.classList.remove('error');
    try {
      const values={};
      for (const [id,input] of inputs) {
        if(input.value.length>1_048_576)throw new Error('Each input can contain up to 1 MiB of text.');
        values[id]=input.value;
      }
      await active?.flush();
      const result=await solve(values);
      if([...inputs].some(([id,input])=>input.value!==values[id])) {
        status.textContent='Inputs changed. Run again to open the updated list.';
        return;
      }
      const next=document.createDocumentFragment();
      element('p',next,{class:'help',text:result.note});
      let session;
      if(result.practice)practice(next,result.practice,slug,download);
      else if(result.review)session=decisions(next,result.review,slug,download);
      else session=sheet(next,result.inventory||result.checkGrid,slug,download);
      active=session;
      detail.replaceChildren(next);
      summary.textContent=result.summary;
    } catch(error) {
      output.classList.add('error');
      summary.textContent=error.message+(detail.childNodes.length?' Previous session still open below.':'');
    } finally {
      run.disabled=false;
    }
    resultsTitle.focus();
  });
}
function button(root, text, handle, cls='secondary') {
  const control=element('button',root,{type:'button',text,class:cls});
  control.addEventListener('click',handle);
  return control;
}

// Keep the existing per-list key and JSON format. Never replace a newer snapshot.
function localList(root,key,initial,valid,imported=false) {
  const status=element('p',root,{class:'sheet-save',role:'status'});
  let last, state=initial, local=true;
  function fallback(message) {
    local=false;
    status.textContent=message+' Changes stay in this tab. Download a CSV before leaving.';
  }
  try {
    last=localStorage.getItem(key);
    if(last!==null) {
      const saved=JSON.parse(last);
      if (!Array.isArray(saved)||saved.length!==initial.length||!saved.every(valid)) fallback('Saved data has an unexpected format and was left intact.');
      else if (!imported) state=saved;
      else if(JSON.stringify(initial)!==JSON.stringify(saved)) fallback('Imported decisions differ from this browser’s saved list. The saved list is unchanged.');
    }
  } catch {fallback('Browser storage is unavailable or unreadable.');}
  if(local) status.textContent=last===null?'Changes save in this browser.':'Saved progress loaded.';
  let writing=Promise.resolve();
  function persist() {
    if(!local) return;
    const next=JSON.stringify(state);
    const write=()=>{
      if(!local) return;
      if(localStorage.getItem(key)!==last) {
        fallback('Another tab changed this list. Its version is safe. Reopen the list to load it.');
        return;
      }
      localStorage.setItem(key,next);
      last=next;
      status.textContent='Saved in this browser.';
    };
    writing=writing.then(()=>navigator.locks?navigator.locks.request(key,write):write())
      .catch(()=>fallback('This change could not be saved.'));
  }
  return {state,persist,flush:()=>writing};
}

function controls(panel, label, choices) {
  const filters=element('div',panel,{class:'sheet-filters'});
  const search=element('input',element('label',filters,{text:label}),{type:'search',autocomplete:'off'});
  const select=element('select',element('label',filters,{text:'Show'}));
  for(const [value,text] of choices) element('option',select,{value,text});
  return {search,select};
}

// Filter shortcuts always retain the active text search.
function shortcuts(panel, select, refresh) {
  const group=element('div',panel,{class:'sheet-shortcuts',role:'group','aria-label':'Quick filters'});
  const choices=Array.from(select.options,option=>{
    const control=button(group,option.textContent,()=>{
      select.value=option.value;
      refresh();
    });
    return {option,control};
  });
  return counts=>{
    choices.forEach(({option,control},i)=>{
      control.textContent=option.textContent+' · '+counts[i];
      control.setAttribute('aria-pressed',String(option.value===select.value));
    });
  };
}

function sheet(root,config,slug,download) {
  const {records,key,days}=config;
  const stock=slug==='stock-counter', week=slug==='habit-week';
  const panel=element('section',root,{class:'sheet', 'aria-label':config.label||'Inventory count'});
  const summary=element('p',panel,{role:'status',class:'sheet-count'});
  const meter=element('progress',panel,{max:records.length,'aria-label':week?'Weekly goals met':stock?'Items counted':'Attendees checked in'});
  const initial=records.map(()=>stock?null:days.map(()=>false));
  const store=localList(panel,key,initial,v=>stock?
    v===null||(Number.isSafeInteger(v)&&v>=0&&v<=1_000_000):
    Array.isArray(v)&&v.length===days.length&&v.every(b=>typeof b==='boolean'));
  const state=store.state, history=[];
  const {search,select}=controls(panel,week?'Find a habit':stock?'Find SKU or item':'Find ID or name',[
    ['all','All entries'],['open',week?'Below goal':stock?'Uncounted':'Not arrived'],
    ['done',week?'Goal met':stock?'Counted':'Arrived'],...(stock?[['diff','Differences only']]:[])]);
  const totals=shortcuts(panel,select,update);
  const advance=button(panel,stock?'Next uncounted item':week?'Next habit below goal':'Next waiting guest',()=>{
    const open=entries.map(({item},i)=>!item.hidden&&item.dataset.done==='false'?i:-1).filter(i=>i>=0);
    if(!open.length)return;
    cursor=open.find(i=>i>cursor)??open[0];
    const item=entries[cursor].item;
    (item.querySelector('input:not(:checked)')||item.querySelector('input')).focus();
  });
  advance.classList.add('sheet-advance');
  let cursor=-1;
  const shown=element('p',panel,{class:'help',role:'status'});
  const list=element('div',panel,{class:'sheet-list'});
  const entries=[];
  const actions=element('div',panel,{class:'actions'});
  const undo=button(actions,'Undo last change',()=>{
    const patch=history.pop();
    if (!patch) return;
    const {i,before}=patch;
    state[i]=before;
    entries[i].apply();
    store.persist();
    update();
    shown.textContent='Undid change to '+records[i][1]+'. '+shown.textContent;
  });
  const invalid = new Set();
  function change(i,value) {
    if(state[i]!==value) {
      history.push({i,before:state[i]});
      if(history.length>100)history.shift();
      state[i]=value;
      store.persist();
    }
    const focused=entries[i].item.contains(document.activeElement);
    entries[i].apply();
    update();
    if(focused && entries[i].item.hidden) {
      const next=entries.find(({item},j)=>j>i&&!item.hidden)||entries.find(({item})=>!item.hidden);
      (next?.item.querySelector('input')||select).focus();
    }
  }
  for(const [i,[id,name,target]] of records.entries()) {
    const item=element('div',list,{class:'sheet-entry'});
    item.addEventListener('focusin',()=>{cursor=i;});
    const meta=element('div',item,{class:'sheet-meta'});
    element('strong',meta,{text:name});
    if(!week)element('span',meta,{text:stock?id+' · Expected '+target:id});
    const line=element('div',item,{class:week?'sheet-week':'sheet-value'});
    const info=element('span',meta,{class:'sheet-info'});
    let apply;
    if(stock) {
      const input=element('input',line,{type:'number',min:0,max:1000000,step:1,inputmode:'numeric','aria-label':'Count for '+id,placeholder:'Count'});
      input.addEventListener('change',()=>{
        const value=input.value===''?null:Number(input.value);
        if(!input.validity.valid || value!==null&&(!Number.isSafeInteger(value)||value<0||value>1000000)) {
          invalid.add(i);
          input.setAttribute('aria-invalid','true');
          info.textContent='Enter 0 to 1,000,000 in whole units.';
          update();
          return;
        }
        invalid.delete(i);
        input.removeAttribute('aria-invalid');
        change(i,value);
      });
      input.onkeydown=event=>{if(event.key==='Enter')input.blur();};
      apply=()=>{
        input.value=state[i]??'';
        const diff=state[i]-target;
        info.textContent=state[i]===null?'Uncounted':diff===0?'Matches':diff>0?'Surplus '+diff:'Short '+(-diff);
      };
    } else {
      const boxes=days.map((day,j)=>{
        const label=element('label',line);
        const box=element('input',label,{type:'checkbox','aria-label':name+' · '+day+(week?'':' · '+id)});
        element('span',label,{text:week?day.slice(0,3):day});
        if(week)element('small',label,{text:day.slice(4)});
        box.onchange=()=>{
          const next=state[i].slice();
          next[j]=box.checked;
          change(i,next);
        };
        return box;
      });
      apply=()=>{
        boxes.forEach((box,j)=>{box.checked=state[i][j];});
        const total=state[i].filter(Boolean).length;
        info.textContent=week?total+' of '+target+(total>=target?' · Goal met':' · '+(target-total)+' left'):state[i][0]?'Checked in':'Waiting';
      };
    }
    apply();
    entries.push({item,apply,query:((week?'':id+' ')+name).toLocaleLowerCase()});
  }
  const header=stock?['SKU','Item','Expected','Counted','Difference']:week?['Habit',...days,'Progress']:['ID','Name','Arrived'];
  const row=([id,name,target],i)=>stock?[id,name,target,state[i]??'',state[i]===null?'':state[i]-target]:
    week?[name,...state[i].map(v=>v?'Yes':''),state[i].filter(Boolean).length+' of '+target]:[id,name,state[i][0]?'Yes':''];
  const full=button(actions,'Download CSV',()=>download(slug,[header,...records.map(row)]));
  const filtered=button(actions,'Export visible rows',()=>download(slug+'-filtered',[header,...records.map(row).filter((_,i)=>!entries[i].item.hidden)]));
  function update() {
    const query=search.value.trim().toLocaleLowerCase();
    let done=0,differences=0,visible=0,found=0,finished=0,open=0;
    entries.forEach(({item,query:text},i)=>{
      const complete=stock?state[i]!==null:week?state[i].filter(Boolean).length>=records[i][2]:state[i][0];
      const diff=stock&&complete&&state[i]!==records[i][2];
      if(complete)done++;
      if(text.includes(query)){found++;if(complete)finished++;if(diff)differences++;}
      item.dataset.done=String(complete);
      const matches=select.value==='all'||(select.value==='diff'?diff:select.value==='done'?complete:!complete);
      item.hidden=!invalid.has(i)&&(!text.includes(query)||!matches);
      if(!item.hidden){visible++;if(!complete)open++;}
    });
    totals([found,found-finished,finished,differences]);
    advance.disabled=!open||invalid.size>0;
    meter.value=done;
    summary.textContent=done+' of '+records.length+(stock?' counted · '+state.filter((v,i)=>v!==null&&v!==records[i][2]).length+' with differences':week?' weekly goals met':' checked in');
    shown.textContent=invalid.size?'Fix invalid counts before exporting.':visible?'Showing '+visible+' of '+records.length:'No entries match these filters.';
    undo.disabled=!history.length||invalid.size>0;
    full.disabled=invalid.size>0;
    filtered.hidden=visible===records.length;
    filtered.disabled=!visible||invalid.size>0;
  }
  search.oninput=select.onchange=update;
  update();
  return store;
}

function decisions(root,{records,key,imported},slug,download) {
  const panel=element('section',root,{class:'sheet','aria-label':'Review queue'});
  const options=['Pending','Keep','Follow up','Archive'];
  const summary=element('p',panel,{class:'sheet-count',role:'status'});
  const meter=element('progress',panel,{max:records.length,'aria-label':'Items reviewed'});
  const store=localList(panel,key,records.map(r=>r[2]),v=>options.includes(v),imported);
  const values=store.state, history=[];
  const {search,select}=controls(panel,'Find ID or title',[['','All decisions'],...options.map(value=>[value,value])]);
  const totals=shortcuts(panel,select,()=>render());
  const jump=button(panel,'Next pending item',()=>{
    const pending=matching.filter(i=>values[i]==='Pending');
    if(!pending.length)return;
    index=pending.find(i=>i>index)??pending[0];
    select.value='Pending';
    render(true);
  });
  jump.classList.add('sheet-advance');
  let matching=[];
  const card=element('div',panel,{class:'sheet-entry'});
  const title=element('h3',card,{tabindex:'-1'});
  const status=element('p',card,{role:'status'});
  const choices=element('div',panel,{class:'actions'});
  let index=Math.max(0,values.indexOf('Pending')), visible=[];
  for(const value of options) {
    button(choices,value==='Pending'?'Reopen':value,()=>{
      if(index<0||values[index]===value)return;
      history.push({index,value:values[index]});
      if(history.length>100)history.shift();
      values[index]=value;
      store.persist();
      const pending=visible.filter(i=>values[i]==='Pending');
      if(value!=='Pending')index=pending.find(i=>i>index)??pending[0]??index;
      render(true);
    },value==='Keep'?'primary':'secondary');
  }
  const nav=element('div',panel,{class:'actions'});
  const prev=button(nav,'Previous item',()=>{index=visible[visible.indexOf(index)-1];render(true);});
  const next=button(nav,'Next item',()=>{index=visible[visible.indexOf(index)+1];render(true);});
  const undo=button(nav,'Undo last change',()=>{
    const last=history.pop();
    if(!last)return;
    values[last.index]=last.value;
    index=last.index;
    select.value=search.value='';
    store.persist();
    render(true);
  });
  const header=['ID','Title','Decision'];
  const row=([id,title],i)=>[id,title,values[i]];
  const actions=element('div',panel,{class:'actions'});
  button(actions,'Download CSV',()=>download(slug,[header,...records.map(row)]));
  const subset=button(actions,'Export visible rows',()=>download(slug+'-filtered',[header,...visible.map(i=>row(records[i],i))]));
  function render(focus=false) {
    const query=search.value.trim().toLocaleLowerCase();
    matching=records.map((_,i)=>i).filter(i=>(records[i][0]+' '+records[i][1]).toLocaleLowerCase().includes(query));
    visible=matching.filter(i=>!select.value||values[i]===select.value);
    const counts=options.map(value=>matching.filter(i=>values[i]===value).length);
    totals([matching.length,...counts]);
    jump.disabled=!counts[0];
    if(!visible.includes(index))index=visible[0]??-1;
    meter.value=values.filter(v=>v!=='Pending').length;
    summary.textContent=meter.value+' of '+records.length+' reviewed · '+visible.length+' visible';
    title.textContent=index<0?'No matching items':records[index][1];
    status.textContent=index<0?'Change the filters to show more.':records[index][0]+' · '+values[index]+' · '+(visible.indexOf(index)+1)+' of '+visible.length;
    choices.hidden=index<0;
    [...choices.children].forEach((button,i)=>{button.disabled=values[index]===options[i];});
    prev.disabled=visible.indexOf(index)<=0;
    next.disabled=index<0||visible.indexOf(index)===visible.length-1;
    undo.disabled=!history.length;
    subset.hidden=!visible.length||visible.length===records.length;
    if(focus)title.focus();
  }
  search.oninput=select.onchange=()=>render();
  render();
  return store;
}

function practice(root,cards,slug,download) {
  const panel=element('section',root,{class:'sheet','aria-label':'Card practice'});
  const summary=element('p',panel,{role:'status',class:'sheet-count'});
  const meter=element('progress',panel,{max:cards.length,'aria-label':'Known cards'});
  const card=element('div',panel,{class:'sheet-entry'});
  const question=element('h3',card,{tabindex:'-1',class:'card-face'});
  const answer=element('p',card,{tabindex:'-1',class:'card-answer'});
  const actions=element('div',panel,{class:'actions'});
  const all=cards.map((_,i)=>i);
  const direction=element('div',panel,{class:'sheet-shortcuts',role:'group','aria-label':'Practice options'});
  card.before(direction);
  let reverse=false;
  const flip=button(direction,'Answer first',()=>{
    remember();
    reverse=!reverse;
    draw();
  });
  const shuffle=button(direction,'Shuffle remaining',()=>{
    if(queue.length<2)return;
    remember();
    const current=queue[0];
    for(let i=queue.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [queue[i],queue[j]]=[queue[j],queue[i]];
    }
    if(queue[0]===current)queue.push(queue.shift());
    draw();
  });
  let queue=all.slice(), missed=new Set(), history=[], attempts=0, total=cards.length;
  function remember(){
    history.push({queue:queue.slice(),missed:new Set(missed),attempts,total,reverse});
    if(history.length>100) history.shift();
  }
  const reveal=button(actions,'Reveal answer',()=>{
    answer.hidden=false;
    reveal.hidden=true;
    again.hidden=known.hidden=false;
    answer.focus();
  },'primary');
  const again=button(actions,'Practice again',()=>{
    remember();
    missed.add(queue[0]);
    queue.push(queue.shift());
    attempts++;
    draw();
  });
  const known=button(actions,'Mark known',()=>{remember();queue.shift();attempts++;draw();},'primary');
  const undo=button(actions,'Undo last change',()=>{
    if(!history.length)return;
    ({queue,missed,attempts,total,reverse}=history.pop());
    draw();
  });
  const retry=button(actions,'Retry missed cards',()=>{
    remember();
    queue=[...missed];
    total=queue.length;
    missed=new Set();
    attempts=0;
    draw();
  });
  const restart=button(actions,'Restart deck',()=>{
    remember();
    queue=all.slice();total=cards.length;missed=new Set();attempts=0;
    draw();
  });
  const downloads=element('div',panel,{class:'actions'});
  button(downloads,'Download CSV',()=>download(slug,cards));
  const exportMissed=button(downloads,'Download missed cards',()=>download(slug+'-missed',[...missed].map(i=>cards[i])));
  function draw(focus=true) {
    meter.max=total;
    meter.value=total-queue.length;
    summary.textContent=meter.value+' of '+total+' marked known · '+attempts+' attempts · '+missed.size+' missed';
    direction.hidden=!queue.length;
    flip.setAttribute('aria-pressed',String(reverse));
    shuffle.disabled=queue.length<2;
    reveal.textContent=reverse?'Reveal prompt':'Reveal answer';
    question.textContent=cards[queue[0]]?.[reverse?1:0]??'Session complete';
    answer.textContent=cards[queue[0]]?.[reverse?0:1]??'';
    again.hidden=known.hidden=answer.hidden=true;
    reveal.hidden=!queue.length;
    undo.disabled=!history.length;
    retry.hidden=Boolean(queue.length)||!missed.size;
    restart.hidden=Boolean(queue.length);
    exportMissed.hidden=!missed.size;
    if(focus)question.focus();
  }
  draw(false);
}
