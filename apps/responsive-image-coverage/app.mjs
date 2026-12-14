import { columnIndex,table } from './common.mjs';

export function solve({ srcset,slots,excess }) {
  if (!srcset.trim()) throw new Error('Paste a width-based srcset.');
  const limit=Number(excess);
  if (!excess.trim() || !Number.isFinite(limit) || limit<0 || limit>200) throw new Error('Use a width surplus limit from 0% to 200%.');
  const seen=new Set();
  const entries=srcset.split(',').map(token=>{
    const match=token.trim().match(/^(\S+)\s+([1-9]\d{0,5})w$/);
    if (!match) throw new Error('Use comma-separated URL and width pairs, such as hero-480.jpg 480w.');
    const width=Number(match[2]);
    if (seen.has(width)) throw new Error('Width '+width+'w appears more than once.');
    seen.add(width);
    return {url:match[1],width};
  }).sort((a,b)=>a.width-b.width);
  if (entries.length>100) throw new Error('Use up to 100 source candidates.');
  const data=table(slots,'The display scenarios CSV');
  const columns=['Scenario','Slot','DPR'].map(name=>columnIndex(data.columns,name));
  if (!data.rows.length || data.rows.length>100) throw new Error('Enter 1 to 100 display scenarios.');
  let short=0,surplus=0;
  const rows=data.rows.map((row,index)=>{
    const [name,slot,dpr]=columns.map(column=>row[column].trim());
    if (!name || !slot || !dpr || !Number.isFinite(+slot) || +slot<=0 || +slot>10000 ||
        !Number.isFinite(+dpr) || +dpr<.5 || +dpr>8) throw new Error('Check scenario, slot width and DPR on record '+(index+2)+'.');
    const need=Math.ceil(Number(slot)*Number(dpr));
    const candidate=entries.find(entry=>entry.width>=need)??entries.at(-1);
    const delta=(candidate.width/need-1)*100;
    const finding=delta<0?'Width shortfall':delta-limit>1e-7?'Width surplus':'Covered';
    if (delta<0) short++;
    if (delta-limit>1e-7) surplus++;
    return [name,slot,dpr,need,candidate.width,candidate.url,delta.toFixed(1)+'%',finding];
  });
  return {
    summary:rows.length+(rows.length===1?' scenario · ':' scenarios · ')+short+' short · '+surplus+' oversized',
    note:'Each scenario picks the smallest declared source wide enough for its pixel target, or the largest source if none fits.',
    columns:['Scenario','Slot (CSS px)','DPR','Target px','Candidate px','Source','Width difference','Finding'],
    rows
  };
}
export const app={
  slug:'responsive-image-coverage',title:'Responsive Image Coverage',theme:'blue',layout:'wide',action:'Compare source widths',
  description:'Check whether your declared image widths cover the display sizes and pixel densities you expect.',
  fields:[
    {id:'srcset',label:'Width-based srcset',kind:'area',rows:4,help:'Paste URL and width entries separated by commas. Encode literal commas in URLs.'},
    {id:'slots',label:'Display scenarios CSV',kind:'area',rows:7,file:'.csv',help:'Include Scenario, Slot and DPR. Slot is in CSS pixels.'},
    {id:'excess',label:'Flag width surplus above (%)',initial:'25'}
  ],
  sample:{srcset:'hero-480.jpg 480w, hero-960.jpg 960w, hero-1440.jpg 1440w',excess:'25',
    slots:'Scenario,Slot,DPR\nMobile,360,2\nTablet,720,2\nHigh-density desktop,1000,2'},solve
};
