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
