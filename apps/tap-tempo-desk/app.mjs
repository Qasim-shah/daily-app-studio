import { csv } from './common.mjs';
import { element,save } from './ui.mjs';

export function analyze(intervals,count) {
  const recent=intervals.slice(-count);
  const sorted=[...recent].sort((a,b)=>a-b);
  const middle=Math.floor(sorted.length/2);
  const median=sorted.length%2?sorted[middle]:(sorted[middle-1]+sorted[middle])/2;
  return { bpm:60000/median, range:sorted.at(-1)-sorted[0], size:sorted.length };
}
function renderMeter(root,fixture,window) {
  const intervals=[...fixture];
  let prior;
  const result=element('p',root,{role:'status',class:'summary'});
  const help=element('p',root,{class:'help',text:'Tap once per beat. A pause over three seconds starts a new sequence.'});
  const actions=element('div',root,{class:'actions'});
  const tap=element('button',actions,{type:'button',class:'primary',text:'Tap beat'});
  const reset=element('button',actions,{type:'button',class:'secondary',text:'Reset taps'});
  const download=element('button',actions,{type:'button',class:'secondary',text:'Download CSV'});
  const undo=element('button',actions,{type:'button',class:'secondary',text:'Undo last beat'});
  undo.onclick=()=>{
    if (!intervals.length)return;
    const last=intervals.pop();
    if (prior!==undefined)prior-=last;
    show();
    tap.focus();
  };
  function show() {
    undo.disabled=!intervals.length;
    if (intervals.length<2) {
      result.textContent='Tap at least three beats';
      help.textContent='Captured intervals '+intervals.length+'.';
    } else {
      const current=analyze(intervals,window);
      result.textContent=current.bpm.toFixed(2)+' BPM';
      help.textContent=current.size+' recent intervals · '+current.range.toFixed(0)+' ms spread';
    }
    download.disabled=!intervals.length;
  }
  tap.addEventListener('click',()=>{
    const now=performance.now();
    const delta=now-(prior??now);
    if (prior===undefined || delta>3000) {
      intervals.length=0;
      prior=now;
    } else if (delta>=120) {
      intervals.push(delta);
      prior=now;
      if (intervals.length>300) intervals.shift();
    }
    show();
  });
  reset.addEventListener('click',()=>{
    prior=undefined;
    intervals.length=0;
    show();
    tap.focus();
  });
  download.addEventListener('click',()=>save('tap-tempo-desk.csv',csv([['Interval','Milliseconds'],
    ...intervals.map((value,index)=>[index+1,value.toFixed(2)])]),'text/csv;charset=utf-8'));
  show();
}

export function solve({ count, example }) {
  const window=Number(count);
  if (!Number.isInteger(window) || window<2 || window>32) throw new Error('Use a measurement window from 2 to 32 intervals.');
  const fixture=example.trim()?example.split(',').map(value=>Number(value.trim())):[];
  if (fixture.length>100 || fixture.some(value=>!Number.isFinite(value) || value<120 || value>3000)) {
    throw new Error('Use up to 100 sample intervals from 120 to 3,000 milliseconds.');
  }
  return {
    summary:'Tempo meter ready',
    note:'The estimate uses the median of your most recent intervals. Tap with a pointer or press Enter on the Tap beat button.',
    render:root=>renderMeter(root,fixture,window)
  };
}
export const app={
  slug:'tap-tempo-desk',title:'Tap Tempo Desk',theme:'green',layout:'wide',action:'Open tempo meter',
  description:'Tap a beat to estimate tempo, see timing variation and save the captured intervals.',
  fields:[
    {id:'count',label:'Recent intervals to use',kind:'number',initial:'8'},
    {id:'example',label:'Sample intervals (optional)',help:'Enter comma-separated milliseconds to review an existing set of taps.'}
  ],
  sample:{count:'8',example:'500,510,490,500'},solve
};
