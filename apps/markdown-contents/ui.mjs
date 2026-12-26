import { labelRecords, showPlan } from '../../studio/study.mjs';
import { review } from '../../studio/writing.mjs';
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

function practiceDeck(root, cards) {
  const queue = cards.slice();
  const panel = element('section', root, { class: 'practice', 'aria-label': 'Card practice' });
  element('h3', panel, { text: 'Practice cards' });
  const progress = element('p', panel, { role: 'status', class: 'help' });
  const question = element('p', panel, { class: 'card-face', tabindex: '-1' });
  const answer = element('p', panel, { class: 'card-answer', hidden: '' });
  const actions = element('div', panel, { class: 'actions' });
  const reveal = element('button', actions, { type: 'button', class: 'primary', text: 'Reveal answer' });
  const again = element('button', actions, { type: 'button', class: 'secondary', text: 'Practice again', hidden: '' });
  const known = element('button', actions, { type: 'button', class: 'primary', text: 'Mark known', hidden: '' });

  function show(moveFocus) {
    progress.textContent = (cards.length - queue.length) + ' of ' + cards.length + ' marked known';
    question.textContent = queue[0]?.[0] ?? 'Session complete';
    answer.textContent = queue[0]?.[1] ?? '';
    answer.hidden = true;
    again.hidden = true;
    known.hidden = true;
    reveal.hidden = !queue.length;
    if (moveFocus) question.focus();
  }
  reveal.addEventListener('click', () => {
    answer.hidden = false;
    answer.setAttribute('tabindex', '-1');
    again.hidden = false;
    known.hidden = false;
    reveal.hidden = true;
    answer.focus();
  });
  again.addEventListener('click', () => {
    queue.push(queue.shift());
    show(true);
  });
  known.addEventListener('click', () => {
    queue.shift();
    show(true);
  });
  show(false);
}


function runningClock(root, stages) {
  const panel = element('section', root, { class:'practice clock-panel', 'aria-label':'Rehearsal clock' });
  const title = element('h3', panel, { role:'status' });
  const readout = element('p', panel, { class:'clock-face', 'aria-label':'Time remaining' });
  const actions = element('div', panel, { class:'actions' });
  const toggle = element('button', actions, { type:'button', class:'primary', text:'Start clock' });
  const restart = element('button', actions, { type:'button', class:'secondary', text:'Reset clock' });
  let index=0, remaining=stages[0][1]*1000, deadline=0, handle=null;
  const stop = () => {
    if (handle !== null) clearInterval(handle);
    handle=null;
  };
  function render() {
    const stage=stages[index];
    const label=stage ? stage[0] : 'Rehearsal complete';
    if (title.textContent!==label) title.textContent=label;
    const seconds=Math.ceil(remaining/1000);
    readout.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }
  function tick() {
    if (!panel.isConnected) {stop();return;}
    const now=performance.now();
    while (index<stages.length && now>=deadline) {
      index++;
      if (stages[index]) deadline+=stages[index][1]*1000;
    }
    remaining=index<stages.length?Math.max(0,deadline-now):0;
    if (index>=stages.length) {stop();toggle.hidden=true;}
    render();
  }
  toggle.addEventListener('click',()=>{
    if (handle!==null) {
      tick();
      stop();
      toggle.textContent='Resume clock';
    } else if (stages[index]) {
      deadline=performance.now()+remaining;
      handle=setInterval(tick,150);
      toggle.textContent='Pause clock';
    }
  });
  restart.addEventListener('click',()=>{
    stop();index=0;remaining=stages[0][1]*1000;
    toggle.hidden=false;toggle.textContent='Start clock';render();toggle.focus();
  });
  render();
}

function inventoryCount(root, records, key, slug) {
  const panel=element('section',root,{class:'practice inventory-panel','aria-label':'Inventory count'});
  element('h3',panel,{text:'Count inventory'});
  const progress=element('p',panel,{role:'status',class:'help'});
  let counts=records.map(()=>null);
  let storage=true;
  try {
    const old=JSON.parse(localStorage.getItem(key)||'null');
    if (Array.isArray(old)&&old.length===records.length) {
      counts=old.map(value=>Number.isSafeInteger(value)&&value>=0&&value<=1_000_000?value:null);
    }
  } catch {storage=false;}
  function update() {
    const complete=counts.filter(value=>value!==null).length;
    const differences=counts.filter((value,index)=>value!==null&&value!==records[index][2]).length;
    progress.textContent=complete+' of '+records.length+' counted · '+differences+(differences===1?' difference':' differences')+(storage?'':' · saved for this session');
  }
  const scroll=element('div',panel,{class:'table-scroll',tabindex:'0',role:'region','aria-label':'Count table'});
  const ledger=element('table',scroll);
  const head=element('tr',element('thead',ledger));
  for (const label of ['SKU','Item','Expected','Counted','Difference']) element('th',head,{scope:'col',text:label});
  const body=element('tbody',ledger);
  records.forEach(([sku,label,expected],index)=>{
    const row=element('tr',body);
    for (const value of [sku,label,expected]) element('td',row,{text:value});
    const field=element('input',element('td',row),{type:'number',min:'0',max:'1000000',step:'1','aria-label':'Count for '+sku});
    field.value=counts[index]??'';
    const difference=element('td',row,{text:counts[index]===null?'—':counts[index]-expected});
    field.addEventListener('change',()=>{
      const value=field.value===''?null:Number(field.value);
      if (field.validity.badInput||value!==null&&(!Number.isSafeInteger(value)||value<0||value>1_000_000)) {
        field.setAttribute('aria-invalid','true');
        progress.textContent='Enter a whole count from 0 to 1,000,000 for '+sku+'.';
        return;
      }
      field.removeAttribute('aria-invalid');
      counts[index]=value;
      difference.textContent=value===null?'—':value-expected;
      try {localStorage.setItem(key,JSON.stringify(counts));} catch {storage=false;}
      update();
    });
  });
  const download=element('button',panel,{type:'button',class:'secondary download',text:'Download CSV'});
  download.addEventListener('click',()=>{
    if (panel.querySelector('[aria-invalid=true]')) {
      progress.textContent='Correct invalid counts before downloading.';
      return;
    }
    const rows=records.map(([sku,label,expected],i)=>[sku,label,expected,counts[i]??'',counts[i]===null?'':counts[i]-expected]);
    save(slug+'.csv',csv([['SKU','Item','Expected','Counted','Difference'],...rows]),'text/csv;charset=utf-8');
  });
  update();
}


function beatClock(root,{bpm,beats,accents}) {
  const panel=element('section',root,{class:'practice clock-panel','aria-label':'Metronome'});
  const readout=element('p',panel,{class:'clock-face',text:'—'});
  const status=element('p',panel,{role:'status',class:'help',text:'Ready'});
  const toggle=element('button',panel,{type:'button',class:'primary',text:'Play beat'});
  let audio=null,loop=null;
  function stop(message='Stopped') {
    clearInterval(loop);loop=null;
    if (audio) {audio.close().catch(()=>{});audio=null;}
    status.textContent=message;toggle.textContent='Play beat';
  }
  toggle.addEventListener('click',async()=>{
    if (audio) {stop();return;}
    toggle.disabled=true;
    try {
      audio=new AudioContext();
      const active=audio;
      await active.resume();
      let next=active.currentTime+.08, beat=0;
      function schedule() {
        if (!panel.isConnected) {stop();return;}
        const now=active.currentTime;
        if (next<now-.2) next=now+.03;
        while (next<now+.12) {
          const osc=active.createOscillator(), envelope=active.createGain();
          const index=beat;
          osc.frequency.value=accents.includes(index+1)?1320:850;
          envelope.gain.setValueAtTime(.18,next);
          envelope.gain.exponentialRampToValueAtTime(.001,next+.075);
          osc.connect(envelope);envelope.connect(active.destination);
          osc.start(next);osc.stop(next+.08);
          setTimeout(()=>{if (audio===active) readout.textContent=(index+1)+' / '+beats;},Math.max(0,(next-now)*1000));
          beat=(beat+1)%beats;next+=60/bpm;
        }
      }
      status.textContent='Playing';
      toggle.textContent='Stop beat';
      schedule();
      if (audio===active) loop=setInterval(schedule,35);
    } catch {stop('Audio is unavailable in this browser.');}
    finally {toggle.disabled=false;}
  });
}


function reviewQueue(root,{records,key,imported},slug) {
  const decisions=['Pending','Keep','Follow up','Archive'];
  let values=records.map(record=>record[2]), durable=true, index=0;
  try {
    const old=JSON.parse(localStorage.getItem(key)||'null');
    if (!imported&&Array.isArray(old)&&old.length===records.length&&old.every(value=>decisions.includes(value))) values=old;
  } catch {durable=false;}
  const panel=element('section',root,{class:'practice','aria-label':'Review queue'});
  const summary=element('p',panel,{role:'status',class:'help'});
  const item=element('h3',panel,{tabindex:'-1'});
  const description=element('p',panel,{class:'card-answer'});
  const controls=element('div',panel,{class:'actions'});
  for (const decision of decisions) {
    if (decision==='Pending') continue;
    const button=element('button',controls,{type:'button',class:decision==='Keep'?'primary':'secondary',text:decision});
    button.addEventListener('click',()=>{
      values[index]=decision;
      try {localStorage.setItem(key,JSON.stringify(values));} catch {durable=false;}
      const unresolved=values.findIndex((value,i)=>i>index&&value==='Pending');
      const first=values.indexOf('Pending');
      index=unresolved>=0?unresolved:first>=0?first:index;
      render(true);
    });
  }
  const navigation=element('div',panel,{class:'actions'});
  const previous=element('button',navigation,{type:'button',class:'secondary',text:'Previous item'});
  const next=element('button',navigation,{type:'button',class:'secondary',text:'Next item'});
  const download=element('button',navigation,{type:'button',class:'secondary',text:'Download CSV'});
  previous.addEventListener('click',()=>{index--;render(true);});
  next.addEventListener('click',()=>{index++;render(true);});
  download.addEventListener('click',()=>{
    const rows=records.map(([id,title],i)=>[id,title,values[i]]);
    save(slug+'.csv',csv([['ID','Title','Decision'],...rows]),'text/csv;charset=utf-8');
  });
  function render(focus) {
    summary.textContent=values.filter(value=>value!=='Pending').length+' of '+records.length+' reviewed'+(durable?'':' · saved for this session');
    item.textContent=records[index][1];
    description.textContent=records[index][0]+' · '+values[index];
    previous.disabled=index===0;
    next.disabled=index===records.length-1;
    if (focus) item.focus();
  }
  render(false);
}


function checkGrid(root, config, slug) {
  const {records,days,key,label,progressMode}=config;
  let state=records.map(()=>days.map(()=>false)), durable=true;
  try {
    const old=JSON.parse(localStorage.getItem(key)||'null');
    if (Array.isArray(old)&&old.length===records.length&&old.every(row=>Array.isArray(row)&&row.length===days.length&&row.every(value=>typeof value==='boolean'))) state=old;
  } catch {durable=false;}
  const panel=element('section',root,{class:'practice','aria-label':label});
  const progress=element('p',panel,{role:'status',class:'help'});
  const panelTable=element('div',panel,{class:'table-scroll',tabindex:'0',role:'region','aria-label':label+' table'});
  const table=element('table',panelTable,{class:'check-grid'});
  const head=element('tr',element('thead',table));
  const header=progressMode==='attendance'?['ID','Name',...days]:['Habit',...days,'Progress'];
  header.forEach(title=>element('th',head,{scope:'col',text:title}));
  const body=element('tbody',table);
  function status() {
    const checked=state.flat().filter(Boolean).length;
    progress.textContent=(progressMode==='attendance'?checked+' of '+records.length+' checked in':checked+(checked===1?' complete mark':' complete marks'))+(durable?'':' · saved for this session');
  }
  records.forEach(([id,title,target],row)=>{
    const tr=element('tr',body);
    if (progressMode==='attendance') element('td',tr,{text:id});
    element('th',tr,{scope:'row',text:title});
    const meter=progressMode==='habit'?element('td',tr):null;
    function update() {if (meter) meter.textContent=state[row].filter(Boolean).length+' of '+target;}
    days.forEach((day,i)=>{
      const cell=element('td',tr);
      if (meter) tr.insertBefore(cell,meter);
      const toggle=element('input',cell,{type:'checkbox','aria-label':title+' · '+day});
      toggle.checked=state[row][i];
      toggle.addEventListener('change',()=>{
        state[row][i]=toggle.checked;
        try {localStorage.setItem(key,JSON.stringify(state));} catch {durable=false;}
        update();status();
      });
    });
    update();
  });
  const button=element('button',panel,{type:'button',class:'secondary download',text:'Download CSV'});
  button.addEventListener('click',()=>{
    const rows=records.map(([id,title,target],index)=>{
      const cells=state[index].map(value=>value?'Yes':'');
      return progressMode==='attendance'?[id,title,...cells]:[title,...cells,state[index].filter(Boolean).length+' of '+target];
    });
    save(slug+'.csv',csv([header,...rows]),'text/csv;charset=utf-8');
  });
  status();
}

function lapRecorder(root,{title},slug) {
  const panel=element('section',root,{class:'practice clock-panel','aria-label':'Lap recorder'});
  element('h3',panel,{text:title});
  const display=element('p',panel,{class:'clock-face','aria-label':'Elapsed time',text:'0.000'});
  const status=element('p',panel,{role:'status',class:'help',text:'0 laps'});
  element('label',panel,{for:'lap-label',text:'Next lap label'});
  const label=element('input',panel,{id:'lap-label',maxlength:'100'});
  const buttons=element('div',panel,{class:'actions'});
  const run=element('button',buttons,{type:'button',class:'primary',text:'Start session'});
  const mark=element('button',buttons,{type:'button',class:'secondary',text:'Mark lap',disabled:''});
  const download=element('button',buttons,{type:'button',class:'secondary',text:'Download CSV',disabled:''});
  const list=element('ol',panel,{class:'lap-list','aria-label':'Recorded laps'});
  let elapsed=0,started=0,timer=null;
  const laps=[];
  const ms=()=>elapsed+(timer===null?0:performance.now()-started);
  const show=value=>(value/1000).toFixed(3);
  run.addEventListener('click',()=>{
    if (timer!==null) {
      elapsed=ms();clearInterval(timer);timer=null;
      display.textContent=show(elapsed);
      run.textContent='Resume session';mark.disabled=true;
    } else {
      started=performance.now();
      timer=setInterval(()=>{
        if (!panel.isConnected) {clearInterval(timer);timer=null;return;}
        display.textContent=show(ms());
      },60);
      run.textContent='Pause session';mark.disabled=laps.length>=500;
    }
  });
  mark.addEventListener('click',()=>{
    if (timer===null||laps.length>=500) return;
    const total=ms(),split=total-(laps.at(-1)?.[2]||0),name=label.value.trim()||'Lap '+(laps.length+1);
    laps.push([name,split,total]);
    element('li',list,{text:name+' · '+show(split)+' s'});
    label.value='';download.disabled=false;mark.disabled=laps.length>=500;
    status.textContent=laps.length+(laps.length===1?' lap':' laps');
  });
  download.addEventListener('click',()=>save(slug+'.csv',csv([['Lap','Label','Split seconds','Elapsed seconds'],
    ...laps.map(([name,split,total],i)=>[i+1,name,show(split),show(total)])]),'text/csv;charset=utf-8'));
}

function outlineList(root, nodes) {
  const list = element('ul', root, { class: 'outline-list' });
  for (const { label, children } of nodes) {
    const item = element('li', list);
    if (children.length) {
      const branch = element('details', item);
      element('summary', branch, { text: label });
      outlineList(branch, children);
    } else {
      item.textContent = label;
    }
  }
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
    status.textContent = 'Example loaded.';
    run.focus();
  });

  const output = element('section', workspace, { class: 'results panel', 'aria-labelledby': 'results-title' });
  const resultsTitle = element('h2', output, { id: 'results-title', text: 'Results', tabindex: '-1' });
  const summary = element('p', output, { id: 'summary', class: 'summary', role: 'status', text: 'Enter your inputs or load the example.' });
  const detail = element('div', output);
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
      if (result.plan) showPlan(detail, result.plan);
      review(detail, result.locations, inputs, values);
      if (result.note) element('p', detail, { class: 'help', text: result.note });
      if (result.practice) practiceDeck(detail, result.practice);
      if (result.timer) runningClock(detail,result.timer);
      if (result.metro) beatClock(detail,result.metro);
      if (result.inventory) inventoryCount(detail,result.inventory.records,result.inventory.key,slug);
      if (result.review) reviewQueue(detail,result.review,slug);
      if (result.checkGrid) checkGrid(detail,result.checkGrid,slug);
      if (result.laps) lapRecorder(detail,result.laps,slug);
      if (result.outline) outlineList(detail, result.outline);
      if (result.render) result.render(detail);
      if (result.gridDemo) {
        const {columns,gap}=result.gridDemo;
        const grid=element('div',detail,{class:'layout-demo','aria-label':'Grid preview'});
        grid.style.gridTemplateColumns='repeat('+columns+', minmax(0,1fr))';
        grid.style.gap=Math.min(gap,48)+'px';
        for (let i=0;i<columns*2;i++) element('div',grid,{text:i+1});
      }
      if (result.image) {
        const url = URL.createObjectURL(result.image.blob);
        const image = element('img', detail, { class: 'result-image', alt: result.image.alt });
        const dispose = () => URL.revokeObjectURL(url);
        image.addEventListener('load', dispose, { once: true });
        image.addEventListener('error', dispose, { once: true });
        image.src = url;
      }
      if (result.typeRamp) {
        const specimens=element('ul',detail,{class:'specimens','aria-label':'Fluid type preview'});
        for (const [label,rule] of result.typeRamp) {
          const specimen=element('li',specimens);
          element('span',specimen,{text:label,class:'help'});
          const example=element('p',specimen,{text:'The quick brown fox'});
          example.style.fontSize=rule;
        }
      }
      if (result.audio) {
        const url=URL.createObjectURL(result.audio.blob);
        const player=element('audio',detail,{class:'audio-preview',controls:'',preload:'metadata','aria-label':result.audio.label ?? 'Trimmed audio preview'});
        detail.addEventListener('studio-reset',()=>URL.revokeObjectURL(url),{once:true});
        player.loop=Boolean(result.audio.loop);
        player.src=url;
      }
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
        const scroll = element('div', detail, { class: 'table-scroll', tabindex: '0', role: 'region', 'aria-label': 'Results table' });
        const table = element('table', scroll, { 'aria-label': 'Results' });
        const heading = element('tr', element('thead', table));
        for (const label of result.columns) element('th', heading, { scope: 'col', text: label });
        const tbody = element('tbody', table);
        for (const row of result.rows.slice(0, 200)) {
          const tr = element('tr', tbody);
          for (const cell of row) element('td', tr, { text: String(cell ?? '') });
        }
        labelRecords(table);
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
