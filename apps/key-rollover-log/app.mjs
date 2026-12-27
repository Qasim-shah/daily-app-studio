import { csv } from './common.mjs';
import { element,save } from './ui.mjs';

function capture(root,expected) {
  const zone=element('div',root,{class:'pin-surface key-capture',tabindex:'0',role:'group','aria-label':'Keyboard capture area'});
  element('strong',zone,{text:'Focus here and hold the listed keys'});
  const status=element('p',root,{role:'status',text:'Peak overlap 0 of '+expected.length});
  const keys=element('ul',root,{class:'pin-notes','aria-label':'Expected keys'});
  const state=new Map(expected.map(code=>{
    const row=element('li',keys);
    element('strong',row,{text:code});
    return [code,element('span',row,{text:'Released'})];
  }));
  const actions=element('div',root,{class:'actions'});
  const reset=element('button',actions,{type:'button',class:'secondary',text:'Reset capture'});
  const download=element('button',actions,{type:'button',class:'secondary',text:'Download CSV',disabled:''});
  const progress=element('p',root,{class:'capture-progress'});
  const limit=1000;
  const observed=new Set();
  const held=new Set();
  let peak=0,start=0,best=[];
  const log=[];
  function show() {
    for (const [code,label] of state) label.textContent=held.has(code)?'Held':'Released';
    const missing=expected.filter(code=>!observed.has(code));
    const full=log.length===limit;
    const text='Peak overlap '+peak+' of '+expected.length+(full?' · Capture full. Download or reset to continue.':peak===expected.length?' · All keys overlapped.':'');
    progress.textContent=log.length+' / '+limit+' events · '+(missing.length?'Not yet observed — '+missing.join(', '):'Every key observed')+
      (peak && peak<expected.length?' · Best overlap — '+best.join(', '):'');
    if (status.textContent!==text) status.textContent=text;
  }
  function record(event,down) {
    if (!state.has(event.code) || down && (event.ctrlKey || event.metaKey || event.altKey || event.repeat)) return;
    if (log.length>=limit) return;
    event.preventDefault();
    if (down===held.has(event.code)) return;
    if (down) held.add(event.code);
    else held.delete(event.code);
    if (down) observed.add(event.code);
    if (held.size>peak) best=[...held];
    peak=Math.max(peak,held.size);
    const time=performance.now();
    if (!log.length) start=time;
    log.push([event.code,down?'Down':'Up',(time-start).toFixed(1),held.size,peak]);
    if (log.length===limit) held.clear();
    download.disabled=false;
    show();
  }
  show();
  zone.addEventListener('keydown',event=>record(event,true));
  zone.addEventListener('keyup',event=>record(event,false));
  zone.addEventListener('blur',()=>{
    held.clear();
    show();
  });
  reset.addEventListener('click',()=>{
    log.length=0;
    peak=0;
    best=[];
    observed.clear();
    held.clear();
    download.disabled=true;
    show();
    zone.focus();
  });
  download.addEventListener('click',()=>save('key-rollover-log.csv',csv([['Code','Event','Elapsed milliseconds','Keys held','Peak'],...log]),'text/csv;charset=utf-8'));
}

export function solve({ keys }) {
  const expected=keys.split(/[\s,]+/).filter(Boolean);
  if (expected.length<2 || expected.length>12 || new Set(expected).size!==expected.length ||
      expected.some(code=>!/^(?:Key[A-Z]|Digit[0-9]|Arrow(?:Left|Right|Up|Down)|Space|Numpad[0-9])$/.test(code))) {
    throw new Error('Enter 2 to 12 distinct letter, digit, arrow, Space, or Numpad key codes.');
  }
  return {summary:expected.length+' keys ready to test',
    note:'The log records the selected key codes while the capture area has focus. Tab moves focus out of the capture.',
    render:root=>capture(root,expected)};
}

export const app={
  slug:'key-rollover-log',title:'Key Rollover Log',theme:'ink',layout:'wide',action:'Set up capture',
  description:'Test whether your browser receives a selected keyboard combination at the same time and save the observed key events.',
  fields:[{id:'keys',label:'Key codes to test',wide:true,help:'Separate codes with spaces, for example KeyA KeyS KeyD.'}],
  sample:{keys:'KeyA KeyS KeyD'},solve
};
