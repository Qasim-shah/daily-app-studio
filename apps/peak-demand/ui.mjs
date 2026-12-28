import {labelRecords} from '../../studio/study.mjs';
import {spec,app} from './app.mjs';
import {insist} from './common.mjs';
const $=s=>document.querySelector(s);
const loadState=document.createElement('p');loadState.id='load-state';loadState.setAttribute('role','status');
const fields=$('#fields'), out=$('#out'), save=$('#save');
let report=null, ticket=0, loading=false;
let closePreview=()=>{};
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
  closePreview();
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
  if(loading){ loadState.textContent='Finish or cancel the preview before comparing windows.'; return; }
  try{
    const input=read(), r=spec.run(input);
    message(r.title,r.detail,'Result  /  '+spec.category,false);
    const table=create('table'),head=table.createTHead().insertRow(),body=table.createTBody();
    for(const name of r.columns){
      const th=create('th',name);th.scope='col';head.append(th);
    }
    for(const [i,row] of r.rows.entries()){
      const tr=body.insertRow();
      if(r.warnings?.includes(i)) tr.className='warn';
      for(const x of row) tr.append(create('td',x));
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
    const items=r.series.map((watts,i)=>[i*5,watts]).sort((a,b)=>b[1]-a[1]);
    const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
    note.textContent=r.data.tiedRolling+' rolling windows at peak · '+r.data.tiedFixed+' fixed windows at peak';
    toggle.textContent='Show highest windows';
    const ordered=create('ol');
    ordered.hidden=true;
    tools.append(ordered);
    for(const [start,watts] of items.slice(0,10))ordered.append(create('li',time(start)+'–'+time(start+15)+' · '+watts+' W'));
    toggle.setAttribute('aria-expanded','false');
    toggle.onclick=()=>{
      ordered.hidden=!ordered.hidden;
      toggle.setAttribute('aria-expanded',String(!ordered.hidden));
      toggle.textContent=ordered.hidden?'Show highest windows':'Hide highest windows';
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
  const input=document.getElementById(spec.file);
  const panel=create('section',null,'meter-review session-extra');
  panel.setAttribute('aria-label','Review imported day');
  const summary=create('p'), use=create('button','Use these readings','meter-use');
  const cancel=create('button','Cancel','meter-cancel');
  const undo=create('button','Undo reading import','meter-undo');
  for(const b of [use,cancel,undo]) b.type='button';
  panel.append(summary,use,cancel);
  fields.append(panel,undo);
  let previous, pending;
  closePreview=()=>{
    ticket++;
    pending=undefined;
    panel.hidden=true;
    summary.textContent='';
    loading=false;
    undo.hidden=previous===undefined;
  };
  closePreview();
  window.addEventListener('pagehide',()=>{ previous=undefined; closePreview(); loadState.textContent=''; });
  input.addEventListener('input',()=>{ previous=undefined; });
  for (const id of ['sample','clear']) $('#'+id).addEventListener('click',()=>{previous=undefined;closePreview()},true);
  function replace(text) {
    input.value=text;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
    input.setSelectionRange(0,0);
  }
  use.onclick=()=>{
    if(!pending || pending.before!==input.value){closePreview();return;}
    const old=input.value;
    const next=pending.text;
    replace(next);
    if(old!==next){previous=old;undo.hidden=false;}
    loadState.textContent='Day imported. Compare windows to refresh the report.';
  };
  undo.onclick=()=>{
    if(previous===undefined) return;
    replace(previous);
    loadState.textContent='Previous readings restored.';
  };
  cancel.onclick=()=>{
    closePreview();
    loadState.textContent='Import canceled. Current readings kept.';
    upload.focus();
  };
  upload.addEventListener('input',event=>event.stopPropagation());
  upload.addEventListener('change',async event=>{
    event.stopPropagation();
    const file=upload.files[0];if(!file)return;
    upload.value='';
    closePreview();
    const version=ticket,before=input.value;
    loading=true;
    undo.hidden=true;
    loadState.textContent='Checking intervals…';
    try{
      insist(file.size<=300000,'Choose a CSV smaller than 300 KB.');
      const bytes=await file.arrayBuffer();
      if(version!==ticket)return;
      let text;
      try { text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replace(/\r\n?/g,'\n'); }
      catch { throw new Error('Save the CSV as UTF-8 and try again.'); }
      const day=spec.run({readings:text});
      pending={text,before};
      summary.textContent=file.name+' · 288 intervals · '+day.title+'. '+day.detail;
      panel.hidden=false;
      loadState.textContent='Valid day. Current readings are unchanged.';
      if(document.activeElement===upload) use.focus();
    } catch(err) {
      if(version!==ticket)return;
      closePreview();
      loadState.textContent=err.message+' Current readings kept.';
    }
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
