import {journal} from './journal.mjs';
import {library} from './library.mjs';
import {action,announce,copyButton,dialog,icon,node,pinButton,pinned,search} from './shared.mjs';
const $=(s,el=document)=>el.querySelector(s);
const main=$('main');
const slug=location.pathname.split('/').filter(Boolean).filter(x=>x!=='index.html').at(-1);
const item=library.find(a=>a.slug===slug);
const regular=Boolean($('.workspace'));
const pair=slug==='pair-parcel';
const input=pair?$('.desk .sheet'):$('main form');
const result=pair?$('.sheet.output'):$('.results');
const heading=pair?$('h2',result):$('#results-title');
const feedback=pair?$('#feedback'):regular?$('#summary'):$('#out');
const sample=$('button#sample')||$('.actions .secondary',input);
const run=pair?$('#split'):$('[type=submit]',input);
const clear=$('button#clear');
const firstField=()=>input.querySelector('textarea,select,input:not([type=hidden]):not([hidden])');
const home='../../';
function showFinder(){
 if($('dialog[open]'))return;
 const modal=dialog('Find another tool');
 const q=node('input','ds-finder');q.type='search';q.placeholder='Name, task or file type';q.autocomplete='off';
 q.setAttribute('aria-label','Find a tool');q.autofocus=true;
 const detail=node('p','ds-sub','Opens in a new tab to keep your current work intact.');
 const candidates=library.filter(a=>a.slug!==slug);
 const controls=node('div','ds-finder-controls');
 const topic=node('select','ds-finder-topic');
 topic.setAttribute('aria-label','Filter by category');
 topic.add(new Option('All categories',''));
 for(const title of [...new Set(candidates.map(a=>a.topic))].sort())topic.add(new Option(title,title));
 let pinsOnly=false;
 const pins=action('Pinned','star',()=>{pinsOnly=!pinsOnly;show()});
 pins.classList.add('ds-only-pins');
 const reset=action('Reset filters','',()=>{
  q.value=topic.value='';pinsOnly=false;show();q.focus();
 });
 reset.classList.add('ds-reset-view');
 const meta=node('div','ds-finder-meta');
 controls.append(topic,pins);
 const links=node('div','ds-hits');
 const status=node('p','ds-count');status.setAttribute('role','status');
 function show(){
  const options=search(candidates,q.value).filter(a=>(!topic.value||topic.value===a.topic)&&(!pinsOnly||pinned(a.slug)));
  pins.setAttribute('aria-pressed',String(pinsOnly));
  reset.hidden=!q.value&&!topic.value&&!pinsOnly;
  const focused=links.contains(document.activeElement)?document.activeElement.href:null;
  const order=a=>pinned(a.slug)?0:a.topic===item.topic?1:2;
  options.sort((a,b)=>order(a)-order(b)||a.title.localeCompare(b.title));
  links.replaceChildren();links.scrollTop=0;
  for(const a of options){
   const row=node('a');row.target='_blank';row.rel='noopener noreferrer';row.href=home+'apps/'+a.slug+'/';
   const label=node('div');label.append(node('b','',a.title),node('small','',a.topic));
   row.append(label,icon(pinned(a.slug)?'star':'launch'));links.append(row);
  }
  status.textContent=options.length?options.length+' '+(options.length===1?'match':'matches'):pinsOnly?'No other pinned tools match. Try resetting the filters.':'No matching tools. Try resetting the filters.';
  if(focused)(Array.from(links.children).find(a=>a.href===focused)||q).focus();
 }
 q.addEventListener('input',show);
 q.addEventListener('keydown',e=>{if(e.isComposing)return;
  const first=links.querySelector('a');
  if(e.key==='Enter'&&first){e.preventDefault();first.click()}
  else if(e.key==='ArrowDown'&&first){e.preventDefault();first.focus()}
 });
 links.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
  if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||q).focus()}
 });
 topic.addEventListener('change',show);
 document.addEventListener('studio-pins',show);
 modal.addEventListener('close',()=>document.removeEventListener('studio-pins',show),{once:true});
 meta.append(status,reset);
 modal.append(q,controls,meta,links,detail);show();modal.showModal();q.focus();
}
function nav(){
 document.body.classList.add('ds-tool',regular?'ds-regular':pair?'ds-parcel':'ds-custom');
 const rail=$('body > nav')||node('nav');rail.className='ds-mast';rail.setAttribute('aria-label','Studio navigation');
 const shell=node('div','ds-shell');
 const logo=node('a','ds-brand'),glyph=node('span','ds-logo');
 glyph.append(icon('brand'));logo.append(glyph,'Daily App Studio');logo.href=home;
 const actions=node('div','ds-controls');
 const finder=action('Find a tool','search',showFinder);finder.title='Find a tool (⌘/Ctrl + K)';
 finder.setAttribute('aria-keyshortcuts','Meta+K Control+K');
 actions.append(finder,pinButton(item));shell.append(logo,actions);rail.replaceChildren(shell);
 if(pair)document.body.prepend(rail);
 const skip=node('a','ds-skip','Skip to inputs');skip.href='#'+(firstField()?.id||'ds-start');skip.addEventListener('click',e=>{e.preventDefault();firstField()?.focus()});document.body.prepend(skip);
 const title=$('h1');
 if(regular||pair){
  const tag=node('a','ds-category',item.topic);tag.href=home+'?topic='+encodeURIComponent(item.topic);title.before(tag);
 }
 const jump=node('a','ds-skip','Skip to results');heading.id=heading.id||'ds-results';heading.tabIndex=-1;heading.dataset.studioTitle=item.title;
 jump.href='#'+heading.id;jump.addEventListener('click',e=>{e.preventDefault();heading.focus()});input.prepend(jump);
 if(regular){
  const h2=node('h2','ds-inputs','Inputs');
  const hint=node('span','ds-shortcut','⌘ / Ctrl + Enter');
  hint.setAttribute('aria-hidden','true');h2.append(hint);$('.fields',input).before(h2);
 }
 const footer=$('footer');
 if(footer){
  const section=node('section','ds-related');
  section.setAttribute('aria-label','Related tools');
  section.append(node('h2','','More in '+item.topic));
  const others=library.filter(a=>a.topic===item.topic&&a.slug!==slug);
  for(const a of others.slice(0,3)){
   const link=node('a','',a.title);link.href=home+'apps/'+a.slug+'/';link.target='_blank';link.rel='noopener noreferrer';link.append(icon('launch'));section.append(link);
  }
  footer.before(section);
 }
}
function tableView(table){
 const modal=dialog('Table preview',true);
 const q=node('input','ds-finder');q.type='search';q.autofocus=true;q.setAttribute('aria-label','Filter preview rows');
 q.placeholder='Filter preview rows';q.autocomplete='off';
 const count=node('p','ds-count');count.setAttribute('role','status');
 const note=node('p','ds-sub','Only the preview is filtered. Original downloads include all rows.');
 const scroll=node('div','ds-sheet');scroll.tabIndex=0;scroll.setAttribute('role','region');scroll.setAttribute('aria-label','Matching rows');
 const copy=table.cloneNode(true);copy.removeAttribute('id');scroll.append(copy);
 const rows=Array.from(copy.tBodies[0].rows).map(row=>[row,Array.from(row.cells,c=>c.textContent).join(' ').toLowerCase()]);
 function filter(){
  const keys=q.value.trim().toLowerCase().split(/\s+/);
  let n=0;
  for(const [row,text]of rows){row.hidden=!keys.every(k=>text.includes(k));if(!row.hidden)n++}
  count.textContent=n+' of '+rows.length+' preview '+(rows.length===1?'row':'rows');scroll.scrollTop=0;
 }
 q.oninput=filter;modal.append(q,count,scroll,note);filter();modal.showModal();q.focus();
}
function textEditor(field){
 const modal=dialog('Edit '+(field.labels?.[0]?.textContent?.trim()||'text'),true);
 const draft=node('textarea','ds-editor');draft.value=field.value;draft.spellcheck=false;
 draft.setAttribute('aria-label','Expanded text editor');draft.autofocus=true;draft.autocomplete='off';
 if(field.maxLength>0)draft.maxLength=field.maxLength;
 const stat=node('p','ds-count');
 const update=()=>{const lines=draft.value?draft.value.split('\n').length:0;stat.textContent=lines.toLocaleString()+(lines===1?' line':' lines')+' · '+draft.value.length.toLocaleString()+' characters'};
 const apply=action('Apply changes','check',()=>{
  if(draft.value!==field.value){field.value=draft.value;field.dispatchEvent(new Event('input',{bubbles:true}));}
  modal.close();field.focus();
 });
 apply.classList.add('ds-solid');
 const actions=node('div','ds-editor-actions');actions.append(stat,apply);
 draft.addEventListener('input',update);update();modal.append(draft,actions);modal.showModal();draft.focus();
}
// Input history is held in memory only. Never persist file handles or drafts.
function inputHistory(fields,box,warning){
 const past=[],future=[];
 let last=null;
 const note=node('span','restore-count');
 const back=action('Restore previous inputs','back',()=>move(past,future));
 const forward=action('Redo','',()=>move(future,past));
 forward.classList.add('restore-next');
 const forget=action('Dismiss','',()=>{discard();run.focus()});
 box.append(note,back,forward,forget);
 function refresh(){
  back.disabled=!past.length;
  forward.disabled=!future.length;
  note.textContent=past.length+' earlier · '+future.length+' later · This tab only';
  box.hidden=!past.length&&!future.length;
 }
 function discard(){
  past.length=future.length=0;
  last=null;
  refresh();
 }
 function capture(){
  return fields.map(el=>{
   if(el.type==='file'){
    const transfer=new DataTransfer();
    for(const file of el.files)transfer.items.add(file);
    if(transfer.files.length!==el.files.length)throw Error();
    return transfer.files;
   }
   return ['checkbox','radio'].includes(el.type)?el.checked:el.value;
  });
 }
 function equal(a,b){
  return !!b&&a.every((value,i)=>fields[i].type==='file'?
   value.length===b[i].length&&Array.from(value).every((file,j)=>file===b[i][j]):value===b[i]);
 }
 function problem(){
  const message='Could not back up these inputs. Keep your current selection and try again.';
  const status=$('#form-status');
  if(status)status.textContent=message;
  announce(message);
 }
 function before(event){
  let current;
  try{current=capture()}catch{
   event.preventDefault();
   event.stopImmediatePropagation();
   problem();
   return;
  }
  // Repeated example clicks must not push copies over a real draft.
  if(!equal(current,last)||!past.length){
   if(!equal(current,past.at(-1)))past.push(current);
   if(past.length>5)past.splice(1,1);
  }
  future.length=0;
  refresh();
  warning();
 }
 function after(){
  try{last=capture()}catch{last=null}
 }
 function apply(snapshot){
  fields.forEach((el,i)=>{
   if(el.type==='file')el.files=snapshot[i];
   else if(['checkbox','radio'].includes(el.type))el.checked=snapshot[i];
   else el.value=snapshot[i];
  });
 }
 function move(from,to){
  if(!from.length)return;
  let current;
  try{current=capture()}catch{problem();return}
  const target=from.at(-1);
  try{apply(target)}catch{
   try{apply(current)}catch{}
   problem();
   return;
  }
  to.push(current);
  from.pop();
  last=null;
  firstField()?.dispatchEvent(new Event('input',{bubbles:true}));
  refresh();
  const status=$('#form-status');
  if(status)status.textContent='Inputs restored. Check settings before running again.';
  announce('Inputs restored.');
  firstField()?.focus();
 }
 for(const button of [sample,clear]){
  button?.addEventListener('click',before,true);
  button?.addEventListener('click',after);
 }
 window.addEventListener('pagehide',discard);
 refresh();
}

function enhance(){
 let prior=null,stale=false,hasResult=!regular,revision=0,submitted=0;
 const fields=Array.from(input.querySelectorAll('textarea,select,input'));
 const hint=node('p','ds-warning','Inputs changed. Run the tool again to update these results.');hint.setAttribute('role','status');hint.hidden=true;
 const controls=node('div','ds-result-actions');controls.hidden=true;
 feedback.before(hint);result.append(controls);
 const summary=()=>feedback.innerText.trim();
 const warning=()=>{
  if(!regular)return;
  revision++;
  stale=hasResult&&revision!==submitted;
  hint.hidden=!stale;
 };
 function refresh(){
  if(!regular)hasResult=pair?!$('#all').disabled:!$('#save').disabled;
  const ok=hasResult&&!result.classList.contains('error')&&!run.disabled;
  controls.hidden=!ok;
  if(!ok)return;
  stale=regular&&submitted!==revision;
  hint.hidden=!stale;
  const items=[copyButton('Copy summary',summary)];
  const raw=$('pre.preview',result);
  if(raw)items.push(copyButton('Copy preview',()=>raw.textContent));
  const table=$('table[aria-label="Results"]',result);
  if(table?.tBodies[0]?.rows.length&&!table.querySelector('input,button,select,textarea'))items.push(action('View table','expand',()=>tableView(table)));
  items.push(action('Print results','print',()=>{
    document.body.classList.add('ds-print');try{window.print()}finally{document.body.classList.remove('ds-print')}
  }));
  items.push(action('Back to inputs','up',()=>firstField()?.focus()));
  controls.replaceChildren(...items);
 }
 const obs=new MutationObserver(refresh);
 obs.observe(feedback,{childList:true,subtree:true,characterData:true});
 obs.observe(regular?run:pair?$('#all'):$('#save'),{attributes:true,attributeFilter:['disabled']});
 if(regular){
  input.addEventListener('submit',()=>{if(!run.disabled){hasResult=true;submitted=revision;stale=false;hint.hidden=true;controls.hidden=true;}},true);
  input.addEventListener('input',warning);
  input.addEventListener('change',e=>{if(e.target.type==='file')warning()});
 }
 const box=node('div','ds-restore');box.hidden=true;box.setAttribute('role','status');
 input.append(box);
 if(document.documentElement.dataset.inputHistory==='tab'){
  inputHistory(fields,box,warning);
 }else{
 const undo=action('Restore previous inputs','back',()=>{
  if(!prior)return;
  for(const [el,value]of prior){
   if(el.type==='file')el.files=value;
   else if(el.type==='checkbox'||el.type==='radio')el.checked=value;
   else el.value=value;
  }
  firstField()?.dispatchEvent(new Event('input',{bubbles:true}));
  prior=null;box.hidden=true;
  const old=$('#form-status');if(old)old.textContent='Previous inputs restored.';
  announce('Previous inputs restored.');firstField()?.focus();
 });
 const forget=action('Dismiss','',()=>{prior=null;box.hidden=true;run.focus()});
 box.append(undo,forget);
 function beforeReset(){
  prior=fields.map(el=>{
   if(el.type==='file'){
    const copy=new DataTransfer();
    for(const file of el.files)copy.items.add(file);
    return [el,copy.files];
   }
   return [el,el.type==='checkbox'||el.type==='radio'?el.checked:el.value];
  });
  box.hidden=false;warning();
 }
 sample?.addEventListener('click',beforeReset,true);
 clear?.addEventListener('click',beforeReset,true);
 window.addEventListener('pagehide',()=>{prior=null;box.hidden=true});
 }
 for(const field of fields.filter(f=>f.tagName==='TEXTAREA')){
  const expand=action('Expand','expand',()=>textEditor(field));expand.classList.add('ds-expand');
  const label=field.labels?.[0];
  if(label&&!label.classList.contains('sr')){label.before(expand);expand.setAttribute('aria-label','Expand '+label.textContent)}
  else field.before(expand);
 }
 input.addEventListener('keydown',e=>{
   if((e.metaKey||e.ctrlKey)&&e.key==='Enter'&&!e.isComposing&&!run.disabled){e.preventDefault();run.click()}
 });
 document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'&&!e.isComposing&&!e.target.closest('.key-capture,dialog')){e.preventDefault();showFinder()}
 });

 // Snapshot by explicit request only. Keep the notebook outside the form and
 // result renderer so rebuilding either does not change saved observations.
 const manual=new Set(['loop-seam','tempo-map-export','stereo-path-check','music-map','audio-cut','stereo-balance-audit','gain-window','chord-sheet-transpose','meter-click','fret-map']);
 journal({
  anchor:result,position:'after',css:new URL('./journal.css',import.meta.url).href,
  hint:'Compare inputs, summaries and the first 30 rows of a result. For complete outputs, use the tool’s download.',
  fields:()=>fields.filter(f=>f.type!=='file'||f.classList.contains('batch-picker')||!f.closest('.file-label')),
  enabled:()=>!run.disabled,rerun:manual.has(slug)?null:run,
  read:()=>{
    if(stale)return [['Status','Inputs changed since the last run. Results omitted.']];
    const rows=[['Summary',summary()]];
    const preview=$('pre.preview',result);
    if(preview)rows.push(['Preview',preview.textContent]);
    const table=$('table[aria-label="Results"]',result);
    if(table)for(const [index,row]of Array.from(table.rows).slice(0,31).entries()){
     rows.push([row.closest('thead')?'Columns':'Row '+index,Array.from(row.cells,c=>c.innerText).join(' · ')]);
    }
    if(pair)rows.push(['Files',document.querySelectorAll('#list meter').length]);
    return rows;
  }
 });
 if(!regular)refresh();
}
if(item&&input&&result&&heading&&run&&feedback){nav();enhance()}
