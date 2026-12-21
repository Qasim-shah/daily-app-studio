import { columnIndex,table } from './common.mjs';

const day=86400000;
const base1900=Date.UTC(1899,11,31);
const base1904=Date.UTC(1904,0,1);
const march1900=Date.UTC(1900,2,1);
const maximum=Date.UTC(9999,11,31);

export function convert(serial,system) {
  if (!/^\d{1,7}(?:\.\d{1,10})?$/.test(serial)) return ['—','—','Check serial format'];
  const [whole,fraction='']=serial.split('.');
  const days=Number(whole);
  if (system==='1900' && days===60) return ['—','—','Excel’s fictitious leap day'];
  const instant=system==='1904'?base1904+days*day:base1900+(days>60?days-1:days)*day;
  if (instant>maximum) return ['—','—','Date outside supported range'];
  const milliseconds=fraction?Number(BigInt(fraction)*BigInt(day)/10n**BigInt(fraction.length)):0;
  const when=new Date(instant+milliseconds).toISOString().slice(0,-1);
  const other=system==='1904'?(instant-base1900)/day+(instant>=march1900?1:0):(instant-base1904)/day;
  const serialOut=other<0?'—':String(other)+(fraction?'.'+fraction:'');
  return [when,serialOut,other<0?'Before 1904 system begins':'Converted'];
}
export function solve({ source, system }) {
  const data=table(source,'The spreadsheet CSV');
  const col=columnIndex(data.columns,'Serial');
  const label=data.columns.indexOf('ID');
  if (!data.rows.length || !['1900','1904'].includes(system)) throw new Error('Choose a date system and provide at least one serial.');
  let converted=0;
  const rows=data.rows.map((row,index)=>{
    const original=row[col].trim();
    const response=convert(original,system);
    if (response[0]!=='—') converted++;
    return [row[label]??index+1,original,...response];
  });
  return {
    summary:converted+' of '+rows.length+' serials resolved',
    note:'Date and time are timezone-free. The displayed time uses milliseconds and the alternate serial keeps the original fractional day.',
    columns:['Record',system+' serial','Date and time',(system==='1900'?'1904':'1900')+' serial','Finding'],rows
  };
}
export const app={
  slug:'serial-date-bridge',title:'Serial Date Bridge',theme:'blue',layout:'wide',action:'Resolve spreadsheet dates',
  description:'Translate Excel serial dates between the 1900 and 1904 systems and review ambiguous conversion rows.',
  fields:[
    {id:'source',label:'Spreadsheet serials CSV',kind:'area',rows:7,file:'.csv',help:'Use a Serial column and optional ID.'},
    {id:'system',label:'Source date system',initial:'1900',options:[['1900','Excel 1900'],['1904','Excel 1904']]}
  ],
  sample:{source:'ID,Serial\nEpoch match,1462\nMidday,40729.5\nLegacy leap day,60',system:'1900'},solve
};
