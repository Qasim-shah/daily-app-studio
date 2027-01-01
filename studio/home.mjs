import {library} from './library.mjs';
import {node,icon,pinButton,pinned,search} from './shared.mjs';
const $=s=>document.querySelector(s);
let data=library;
try{
 const response=await fetch('./catalog.json');
 if(response.ok){
  const catalog=await response.json();
  const topics=new Map(library.map(a=>[a.slug,a.topic]));
  if(Array.isArray(catalog)&&catalog.length&&catalog.every(a=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug)&&typeof a.title==='string'&&typeof a.description==='string')){
   data=catalog.map(a=>({...a,topic:topics.get(a.slug)||'Other tools'}));
  }
 }
}catch{/* The packaged catalog remains usable offline. */}
const topics=[...new Set(data.map(a=>a.topic))].sort();
const query=$('#ds-query'),topic=$('#ds-topic'),sort=$('#ds-sort'),list=$('#apps'),all=$('#ds-all'),pins=$('#ds-pins'),empty=$('#ds-empty');
for(const t of topics)topic.add(new Option(t,t));
const topicParam=new URLSearchParams(location.search).get('topic');
if(topics.includes(topicParam))topic.value=topicParam;
let onlyPins=false;
const cards=data.map(a=>{
 const card=node('li','ds-card'),head=node('div','ds-card-head'),body=node('a','ds-card-link');
 head.append(node('span','ds-topic',a.topic),pinButton(a,true));
 body.href='./apps/'+a.slug+'/';const title=node('h2','',a.title);title.append(icon('arrow'));
 body.append(title,node('p','',a.description));card.append(head,body);
 card.dataset.theme=String(topics.indexOf(a.topic)%5);
 return [a,card];
});
$('#ds-caption').textContent=data.length+' browser tools across '+topics.length+' categories. Pin the ones you use most.';
const resetView=node('button','ds-button ds-reset-view','Reset view');
resetView.type='button';
$('#status').before(resetView);
function update(){
 resetView.hidden=!query.value&&!topic.value&&!onlyPins&&sort.value==='catalog';
 let items=search(data,query.value).filter(a=>(!topic.value||a.topic===topic.value)&&(!onlyPins||pinned(a.slug)));
 if(sort.value!=='catalog')items.sort((a,b)=>a.title.localeCompare(b.title,'en')*(sort.value==='abc'?1:-1));
 const visible=new Map(cards),count=data.filter(a=>pinned(a.slug)).length;
 for(const [item,card]of cards){
  const button=card.querySelector('.ds-pin');
  button.setAttribute('aria-pressed',String(pinned(item.slug)));
  button.title=(pinned(item.slug)?'Unpin ':'Pin ')+item.title;
 }
 const focused=document.activeElement;
 list.replaceChildren(...items.map(a=>visible.get(a)));
 if(focused?.isConnected&&focused!==document.body)focused.focus({preventScroll:true});
 else if(focused?.classList.contains('ds-pin'))pins.focus({preventScroll:true});
 pins.textContent='Pinned ('+count+')';pins.setAttribute('aria-pressed',String(onlyPins));all.setAttribute('aria-pressed',String(!onlyPins));
 $('#status').textContent=items.length.toLocaleString()+' '+(items.length===1?'tool':'tools');
 empty.hidden=items.length>0;
 empty.querySelector('p').textContent=onlyPins&&count===0?'Select the star on a tool to pin it here.':'No matching tools. Try another search or category.';
}
query.addEventListener('input',update);
sort.onchange=update;topic.onchange=()=>{try{
 const url=new URL(location.href);
 if(topic.value)url.searchParams.set('topic',topic.value);else url.searchParams.delete('topic');
 history.replaceState(history.state,'',url);
 }catch{/* Filtering should still work if history access is blocked. */}
 update()};
all.onclick=()=>{onlyPins=false;update()};pins.onclick=()=>{onlyPins=true;update()};
function resetLibrary(){
 query.value='';topic.value='';onlyPins=false;sort.value='catalog';
 topic.onchange();query.focus();
}
resetView.onclick=resetLibrary;
$('#ds-clear').onclick=resetLibrary;
document.addEventListener('studio-pins',update);
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!['SELECT','INPUT'].includes(e.target.tagName)){e.preventDefault();query.focus()}
});

update();

// A workflow only stores explicit check marks. The source documents never enter the library.
const workflows = [
  ['Review a web page', [
    ['outline-check','Check the heading hierarchy'],
    ['anchor-ledger','Repair broken internal links'],
    ['alt-inventory','Review image descriptions'],
    ['form-labels','Match prompts to fields'],
    ['table-access','Check table headers'],
    ['focus-order-review','Trace the tab sequence']
  ]],
  ['Clean a spreadsheet', [
    ['delimited-dialect','Identify the file format'],
    ['column-map','Align the column names'],
    ['sequence-check','Find missing or repeated IDs'],
    ['row-delta','Check changes against the original']
  ]],
  ['Plan an event', [
    ['zone-window','Find a shared time'],
    ['equipment-window','Check equipment demand'],
    ['run-sheet','Fit the agenda to the venue hours'],
    ['door-check','Prepare guest check-in']
  ]],
  ['Prepare a product shipment', [
    ['variant-grid','Map the product codes'],
    ['kit-check','Confirm component stock'],
    ['box-fit','Compare padded dimensions'],
    ['carton-scans','Reconcile packed quantities']
  ]]
];
const checklist=$('#ds-workflow'), chooser=$('#ds-route'), steps=$('#ds-steps'), progress=$('#ds-progress');
const bySlug=new Map(data.map(a=>[a.slug,a]));
const memory=new Map();
const prefix='daily-studio.check.v1.';
const activeKey='daily-studio.current-checklist.v1';
const next=$('#ds-next'), meter=$('#ds-meter'), build=$('#ds-build');
const retry=$('#ds-retry');
const pending=new Map();
let unavailable=false;
function checked(key){
 if(!pending.has(key))try{return localStorage.getItem(key)==='1'}catch{unavailable=true}
 return memory.get(key)===true;
}
function save(key,value){
 try{
  if(value===null)localStorage.removeItem(key);
  else localStorage.setItem(key,value);
  pending.delete(key);
 }catch{pending.set(key,value)}
}
retry.onclick=()=>{
 for(const [key,value] of [...pending])save(key,value);
 renderSteps();
 if(retry.hidden)chooser.focus({preventScroll:true});
};
function describeProgress(){
 const boxes=Array.from(steps.querySelectorAll('input'));
 const count=boxes.filter(box=>box.checked).length;
 const remaining=boxes.find(box=>!box.checked);
 const link=remaining?.nextElementSibling;
 progress.textContent=!boxes.length?'No tools pinned':count+' of '+boxes.length+' done'+(!remaining?' · Checklist complete':'');
 build.hidden=Boolean(boxes.length);
 meter.hidden=!boxes.length;
 meter.max=boxes.length || 1;
 meter.value=count;
 next.hidden=!link;
 if(link){
  next.href=link.href;
  next.textContent='Next · '+link.querySelector('strong').textContent;
  next.append(icon('launch'));
 }else{
  next.removeAttribute('href');
  next.replaceChildren();
 }
 const help=chooser.value==='pins'?'Star tools in the library to add them here. Check marks are separate from the templates. ':'';
 retry.hidden=!unavailable&&!pending.size;
 const notice=pending.size?'Unsaved changes stay on this page only. Retry before closing.':
  unavailable?'Some saved checks could not be read. Retry to reload them.':'Checks stay in this browser.';
 $('#ds-retention').textContent=help+notice+' Tools open in a new tab.';
}
function renderSteps(){
 unavailable=false;
 const personal=chooser.value==='pins';
 const selected=personal ? data.filter(a=>pinned(a.slug)).map(a=>[a.slug,a.topic]) : workflows[Number(chooser.value)]?.[1];
 if(!selected)return;
 const focus=document.activeElement;
 const slugBefore=steps.contains(focus) ? focus.closest('li')?.dataset.slug : null;
 const part=focus?.tagName==='A'?'a':'input';
 steps.replaceChildren();
 for(const [slug,label] of selected){
  const tool=bySlug.get(slug);
  if(!tool)continue;
  const key=prefix+(personal?'pins.':'')+slug;
  const item=node('li'), check=node('input'), link=node('a'), description=node('span','',label);
  item.dataset.slug=slug;
  check.type='checkbox';
  check.setAttribute('aria-label','Complete '+tool.title);
  check.checked=checked(key);
  memory.set(key,check.checked);
  check.addEventListener('change',()=>{
   memory.set(key,check.checked);
   save(key,check.checked?'1':null);
   describeProgress();
  });
  link.href='./apps/'+slug+'/';
  link.target='_blank';
  link.rel='noopener';
  link.append(node('strong','',tool.title),description,icon('launch'));
  item.append(check,link);
  steps.append(item);
 }
 describeProgress();
 if(slugBefore){
  const row=Array.from(steps.children).find(item=>item.dataset.slug===slugBefore);
  (row?.querySelector(part)||chooser).focus({preventScroll:true});
 }else if((focus===next&&next.hidden)||(focus===build&&build.hidden))chooser.focus({preventScroll:true});
}
workflows.forEach(([title,pairs],index)=>{
 if(pairs.every(([slug])=>bySlug.has(slug)))chooser.add(new Option(title,String(index)));
});
chooser.add(new Option('My pinned tools','pins'));
checklist.hidden=false;
try{
 const saved=localStorage.getItem(activeKey);
 if(Array.from(chooser.options).some(o=>o.value===saved))chooser.value=saved;
}catch{unavailable=true}
chooser.addEventListener('change',()=>{
 save(activeKey,chooser.value);
 renderSteps();
});
build.onclick=()=>{
 query.value=topic.value='';
 onlyPins=false;
 topic.onchange();
 query.focus();
};
checklist.addEventListener('toggle',()=>{if(checklist.open)renderSteps()});
document.addEventListener('studio-pins',()=>{
 if(checklist.open&&chooser.value==='pins')renderSteps();
});
window.addEventListener('storage',event=>{
 if(checklist.open&&(!event.key||event.key.startsWith(prefix)))renderSteps();
});
window.addEventListener('pageshow',event=>{if(event.persisted&&checklist.open)renderSteps()});
