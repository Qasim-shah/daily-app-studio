const key='daily-studio.pins.v1';
// Only replay edits made here. A different tab may have saved other pins.
const pendingPins=new Map();
let pins=new Set(),recovery,lastButton;
function readPins(){
 const raw=localStorage.getItem(key);
 const value=raw===null?[]:JSON.parse(raw);
 if(!Array.isArray(value)||value.some(name=>typeof name!=='string'))throw new Error('Invalid pin list');
 return new Set(value);
}
try{pins=readPins()}catch{/* A later edit must re-read before writing. */}
function mergePins(saved){
 for(const [slug,on] of pendingPins){
  if(on)saved.add(slug);else saved.delete(slug);
 }
 return saved;
}
function showRetry(readFailed){
 if(!recovery){
  recovery=node('div','ds-pin-recovery ds-shell');
  const status=node('span');
  status.setAttribute('role','status');
  const retry=action('Retry saving pins','',()=>{
   if(!savePins())return;
   announce('Pins saved in this browser.');
   const target=lastButton?.isConnected?lastButton:document.querySelector('#ds-pins');
   target?.focus();
  });
  retry.classList.add('ds-pin-retry');
  recovery.append(status,retry);
  document.querySelector('.ds-mast').after(recovery);
 }
 const count=pendingPins.size;
 recovery.firstChild.textContent=count+(count===1?' unsaved pin change. ':' unsaved pin changes. ')+
  (readFailed?'Could not read saved pins. Nothing was overwritten.':'Retry before leaving this page.');
}
function savePins(){
 let readFailed=true;
 try{
  pins=mergePins(readPins());
  readFailed=false;
  localStorage.setItem(key,JSON.stringify([...pins]));
  pendingPins.clear();
  recovery?.remove();
  recovery=null;
 }catch{
  mergePins(pins);
  showRetry(readFailed);
 }
 refreshPins();
 return !pendingPins.size;
}
const icons={
 brand:'M4 5h16M4 12h10M4 19h13',
 star:'M12 2.8l2.9 5.9 6.6 1-4.8 4.6 1.2 6.6-5.9-3.1-5.9 3.1 1.2-6.6-4.8-4.6 6.6-1Z',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
 arrow:'M5 12h14m-6-6 6 6-6 6', close:'m6 6 12 12M6 18 18 6',
 copy:'M9 8h11v13H9zM5 16H3V3h11v2', print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z',
 launch:'M6 18 18 6M7 6h11v11',
 back:'M18 18H9a5 5 0 0 1 0-10h10m-4-4 4 4-4 4',
 up:'M12 20V4m-7 7 7-7 7 7',expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 check:'m5 12 5 5 9-10'
};
export const node=(tag,cls='',text='')=>{
 const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;
};
export function icon(id){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 svg.setAttribute('class','ds-icon');path.setAttribute('d',icons[id]);svg.append(path);return svg;
}
export function action(title,id,fn){
 const b=node('button','ds-button');b.type='button';
 if(id)b.append(icon(id));b.append(document.createTextNode(title));b.addEventListener('click',fn);return b;
}
export const pinned=slug=>pins.has(slug);
let delay;
export function announce(message){
 let toast=document.querySelector('.ds-toast');
 if(!toast){toast=node('div','ds-toast');toast.setAttribute('role','status');document.body.append(toast)}
 toast.textContent=message;
 clearTimeout(delay);delay=setTimeout(()=>toast.textContent='',3300);
}
export function pinButton(item,compact=false){
 const button=action('','star',()=>{
   lastButton=button;
   pendingPins.set(item.slug,!pinned(item.slug));
   const saved=savePins();
   announce((pinned(item.slug)?'Pinned ':'Unpinned ')+item.title+(saved?'':' · Unsaved. Retry saving pins at the top of this page.'));
 });
 function render(){
   const on=pinned(item.slug);
   button.classList.add('ds-pin');
   button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label','Pin '+item.title);
   button.title=(on?'Unpin ':'Pin ')+item.title;
   button.lastChild.textContent=compact?'':on?'Pinned':'Pin';
 }
 button.dataset.studioPin=item.slug;
 render();return button;
}
function refreshPins(){
   for(const b of document.querySelectorAll('[data-studio-pin]')){
    const active=pinned(b.dataset.studioPin);
    b.setAttribute('aria-pressed',String(active));
    if(b.lastChild.textContent)b.lastChild.textContent=active?'Pinned':'Pin';
    b.title=(active?'Unpin ':'Pin ')+b.getAttribute('aria-label').slice(4);
   }
   document.dispatchEvent(new Event('studio-pins'));
}
function reconcile(){
 try{pins=mergePins(readPins())}catch{return}
 refreshPins();
}
window.addEventListener('storage',event=>{if(event.key===key||event.key===null)reconcile()});
window.addEventListener('pageshow',event=>{if(event.persisted)reconcile()});
const fold=text=>text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
export function search(items,q){
 const terms=fold(q).split(' ').filter(Boolean);
 return items.filter(a=>{const content=fold([a.title,a.slug,a.topic,a.description].join(' '));return terms.every(t=>content.includes(t));});
}
export function dialog(title,wide=false){
 const el=node('dialog','ds-dialog'+(wide?' ds-wide':''));
 const head=node('div','ds-dialog-head'),h=node('h2','',title);
 h.id='ds-modal-title';el.setAttribute('aria-labelledby',h.id);
 const close=action('Close','close',()=>el.close());
 head.append(h,close);el.append(head);document.body.append(el);
 el.addEventListener('close',()=>el.remove(),{once:true});return el;
}
export function copyButton(title,get){
 return action(title,'copy',async()=>{
   const text=get();
   if(!text)return announce('There is no text to copy yet.');
   try{await navigator.clipboard.writeText(text);announce('Copied to clipboard.');}
   catch{
    const modal=dialog('Copy text');const area=node('textarea','ds-manual');
    area.setAttribute('aria-label','Select the text and copy it');area.rows=8;area.readOnly=true;
    area.value=text;modal.append(area);modal.showModal();area.select();
   }
 });
}
