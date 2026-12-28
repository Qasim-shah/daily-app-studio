import {labelRecords} from '../../studio/study.mjs';
import {spec,app} from './app.mjs';
import {insist} from './common.mjs';
const $=s=>document.querySelector(s);
const loadState=document.createElement('p');loadState.id='load-state';loadState.setAttribute('role','status');
const fields=$('#fields'), out=$('#out'), save=$('#save');
let report=null, ticket=0, loading=false;
function create(tag,text,cls) {
  const el=document.createElement(tag);
  if(text!=null) el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function read(){
  return Object.fromEntries(spec.fields.map(([key])=>[key,document.getElementById(key).value]));
}
function message(title,note,label='Check input',bad=true){
  report=null;
  save.disabled=true;
  $('#result').classList.toggle('error',bad);
  out.className='summary'+(bad?' review':'');
  out.replaceChildren(create('div',label,'label'),create('h3',title),create('p',note));
  $('#viz').nextElementSibling?.matches('.session-extra') && $('#viz').nextElementSibling.remove();
  $('#viz').replaceChildren();
  $('#grid').replaceChildren();
}
function dirty(){
  loadState.textContent='';
  ticket++;
  loading=false;
  message('Ready to check', 'Run the check to refresh these results.','Inputs changed',false);
}
function fill(example){
  dirty();
  for(const [key,,sample] of spec.fields) document.getElementById(key).value=example?sample:'';
  if(example){message('Example loaded','Run the check to see the example results.','Example',false);$('.primary').focus()}
  else message('Add your inputs','Fill out the fields, then run the check.','Clear workspace',false);
  if($('#readings-file')) $('#readings-file').value='';
}
function run(){
  if(loading) return;
  try{
    const input=read(), r=spec.run(input);
    message(r.title,r.detail,'Result  /  '+spec.category,false);
    const table=create('table'),head=table.createTHead().insertRow(),body=table.createTBody();
    for(const name of r.columns){
      const th=create('th',name);th.scope='col';head.append(th);
    }
    const starts = [0];
    for (const match of input.urls.matchAll(/\n/g)) starts.push(match.index+1);
    for(const [i,row] of r.rows.entries()){
      const tr=body.insertRow();
      if(r.warnings?.includes(i)) tr.className='warn';
      for(const x of row) tr.append(create('td',x));
      if (tr.classList.contains('warn')) {
        const line = row[0];
        const go = create('button','Find line '+line);
        go.type = 'button';
        go.onclick = () => {
          const urls = $('#urls');
          if (urls.value !== input.urls) { dirty(); return; }
          const end = starts[line] === undefined ? urls.value.length : starts[line]-1;
          urls.focus();
          urls.setSelectionRange(starts[line-1],end);
        };
        tr.lastElementChild.replaceChildren(go);
      }
    }
    table.setAttribute('aria-label','Results');$('#grid').append(table);
    labelRecords(table);
    if(spec.draw) spec.draw(r,$('#viz'));
    const tools=create('div',null,'session-extra');
    const note=create('p');
    note.setAttribute('role','status');
    const toggle=create('button',null,'secondary');
    toggle.type='button';
    tools.append(note,toggle);
    $('#viz').after(tools);
    note.textContent=Object.entries(r.data.findings).map(([reason,n])=>reason+' × '+n).join(' · ');
    toggle.textContent='Show issues only';
    toggle.disabled=!r.warnings.length;
    toggle.setAttribute('aria-pressed','false');
    toggle.onclick=()=>{
      const active=toggle.getAttribute('aria-pressed')!=='true';
      toggle.setAttribute('aria-pressed',String(active));
      toggle.textContent=active?'Show all links':'Show issues only';
      for(const row of body.rows)row.hidden=active&&!row.classList.contains('warn');
    };

    report={tool:spec.title,version:'1.1',columns:r.columns,rows:r.rows,summary:r.title,note:r.detail,values:r.data};
    save.disabled=false;
  } catch(err){message('Review the inputs',err.message)}
}
for(const [key,name,sample,hint,height] of spec.fields){
  const box=create('div',null,'field'),label=create('label',name);
  const field=create(height?'textarea':'input'),note=create('p',hint,'hint');
  field.id=key;field.name=key;field.spellcheck=false;label.htmlFor=key;note.id=key+'-help';
  field.setAttribute('aria-describedby',note.id);field.setAttribute('autocapitalize','off');
  if(height)field.rows=height;
  field.maxLength=300000;field.autocomplete='off';
  box.append(label,field,note);fields.append(box);
}
if(spec.file){
  const label=create('label','Load a local CSV instead'),upload=create('input');
  upload.id='readings-file';label.htmlFor='readings-file';upload.type='file';upload.accept='.csv,.txt';
  fields.append(label,upload,loadState);
  upload.addEventListener('change',async()=>{
    const file=upload.files[0];if(!file)return;
    dirty();const pending=ticket;loading=true;
    try{
      insist(file.size<=300000,'Choose a CSV smaller than 300 KB.');
      const contents=await file.text();if(ticket!==pending)return;
      document.getElementById(spec.file).value=contents;
      loading=false;loadState.textContent='Loaded '+file.name+'.';$('.primary').focus();
    }catch(err){if(ticket===pending){loading=false;message('File unavailable',err.message)}}
  });
}
fields.addEventListener('input',dirty);
$('#editor').addEventListener('submit',ev=>{
  ev.preventDefault();run();
  $('#results-title').focus();
});
$('#sample').onclick=()=>fill(true);
$('#clear').onclick=()=>{fill(false);fields.querySelector('input,textarea').focus()};
save.onclick=()=>{
  if(!report)return;
  const href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));
  const a=create('a');a.href=href;a.download=app.slug+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(href),2000);
};
fill(false);
