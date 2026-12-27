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
function update(){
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
sort.onchange=update;topic.onchange=()=>{history.replaceState(null,'',location.pathname+(topic.value?'?topic='+encodeURIComponent(topic.value):''));update()};
all.onclick=()=>{onlyPins=false;update()};pins.onclick=()=>{onlyPins=true;update()};
$('#ds-clear').onclick=()=>{query.value='';topic.value='';onlyPins=false;topic.onchange();query.focus()};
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
let local=true;
const prefix='daily-studio.check.v1.';
function checked(slug){
 if(local)try{return localStorage.getItem(prefix+slug)==='1'}catch{local=false}
 return memory.get(slug)===true;
}
function describeProgress(){
 const boxes=steps.querySelectorAll('input');
 const count=Array.from(boxes).filter(box=>box.checked).length;
 progress.textContent=count+' of '+boxes.length+' done'+(count===boxes.length?' · Checklist complete':'');
 $('#ds-retention').textContent=local?'Checks stay in this browser. Each tool opens in a new tab.':'Checks last on this page only. Each tool opens in a new tab.';
}
function renderSteps(){
 const selected=workflows[Number(chooser.value)];
 if(!selected)return;
 steps.replaceChildren();
 for(const [slug,label] of selected[1]){
  const item=node('li'), check=node('input'), link=node('a'), description=node('span','',label);
  const tool=bySlug.get(slug);
  if(!tool)continue;
  check.type='checkbox';
  check.setAttribute('aria-label','Complete '+tool.title);
  check.checked=checked(slug);
  memory.set(slug,check.checked);
  check.addEventListener('change',()=>{
   memory.set(slug,check.checked);
   if(local)try{
    if(check.checked)localStorage.setItem(prefix+slug,'1');
    else localStorage.removeItem(prefix+slug);
   }catch{local=false}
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
}
workflows.forEach(([title,pairs],index)=>{
 if(pairs.every(([slug])=>bySlug.has(slug)))chooser.add(new Option(title,String(index)));
});
checklist.hidden=!chooser.length;
chooser.addEventListener('change',renderSteps);
checklist.addEventListener('toggle',()=>{if(checklist.open)renderSteps()});
window.addEventListener('storage',event=>{
 if(!local || !checklist.open || (event.key && !event.key.startsWith(prefix)))return;
 const focused=steps.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null;
 renderSteps();
 if(focused)Array.from(steps.querySelectorAll('input')).find(el=>el.getAttribute('aria-label')===focused)?.focus({preventScroll:true});
});
