import { bitmapBlob,columnIndex,table } from './common.mjs';

export function compare(rows,tolerance) {
  return rows.map(([sample,ref,check])=>{
    const difference=check-ref;
    const rounding=Number.EPSILON*8*Math.max(1,Math.abs(ref),Math.abs(check),tolerance);
    return {sample,ref,check,difference,flag:Math.abs(difference)-tolerance>rounding};
  });
}

export async function solve({ source,limit,units }) {
  const data=table(source,'The measurement CSV');
  const columns=['Sample','Reference','Comparison'].map(name=>columnIndex(data.columns,name));
  const tolerance=Number(limit), unit=units.trim();
  if (!limit.trim() || !Number.isFinite(tolerance) || tolerance<0 || tolerance>1e12 ||
      unit.length>16 || !data.rows.length || data.rows.length>600) {
    throw new Error('Use a nonnegative difference limit, short units and 1 to 600 samples.');
  }
  const seen=new Set();
  const values=data.rows.map((row,index)=>{
    const [sample,a,b]=columns.map(column=>row[column].trim());
    if (!sample || seen.has(sample) || !a || !b || [a,b].some(value=>!Number.isFinite(+value)||Math.abs(+value)>1e12)) {
      throw new Error('Check the unique sample label and its two measurements on record '+(index+2)+'.');
    }
    seen.add(sample);
    return [sample,+a,+b];
  });
  const records=compare(values,tolerance);
  const average=records.reduce((sum,record)=>sum+record.difference,0)/records.length;
  const maximum=Math.max(...records.map(record=>Math.abs(record.difference)));
  const outside=records.filter(record=>record.flag).length;
  const canvas=document.createElement('canvas');
  canvas.width=640;
  canvas.height=420;
  const ctx=canvas.getContext('2d');
  const numeric=records.flatMap(({ref,check})=>[ref,check]);
  let low=Math.min(...numeric);
  let high=Math.max(...numeric);
  const margin=(high-low)*.065 || Math.max(.01,Math.abs(high)*.015);
  low-=margin;
  high+=margin;
  const x=value=>67+(value-low)/(high-low)*540;
  const y=value=>365-(value-low)/(high-low)*330;
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,640,420);
  ctx.strokeStyle='#8da9c1';
  ctx.strokeRect(67,35,540,330);
  ctx.fillStyle='#172e44';
  ctx.font='15px system-ui';
  ctx.fillText('Comparison '+(unit?'('+unit+')':''),68,25);
  ctx.fillText('Reference '+(unit?'('+unit+')':''),505,402);
  ctx.font='12px system-ui';
  ctx.fillText(low.toPrecision(4),67,384);
  ctx.fillText(high.toPrecision(4),550,384);
  ctx.setLineDash([6,5]);
  ctx.beginPath();
  ctx.moveTo(x(low),y(low));
  ctx.lineTo(x(high),y(high));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const record of records) {
    ctx.fillStyle=record.flag?'#97294d':'#286887';
    const px=x(record.ref),py=y(record.check);
    if (record.flag) ctx.fillRect(px-4,py-4,8,8);
    else {
      ctx.beginPath();
      ctx.arc(px,py,4,0,Math.PI*2);
      ctx.fill();
    }
  }
  const blob=await bitmapBlob(canvas);
  return {
    summary:values.length+(values.length===1?' pair · ':' pairs · ')+outside+' outside the chosen limit',
    note:'Mean difference '+Number(average.toPrecision(7))+' and largest absolute difference '+Number(maximum.toPrecision(7))+
      (unit?' '+unit:'')+'. Square points are outside the limit.',
    columns:['Sample','Reference','Comparison','Comparison minus reference','Finding'],
    rows:records.map(({sample,ref,check,difference,flag})=>[sample,ref,check,Number(difference.toPrecision(9)),flag?'Outside limit':'Within limit']),
    image:{blob,alt:'Paired measurements plotted against a line of equal values'}
  };
}

export const app={
  slug:'measurement-pair-check',title:'Measurement Pair Check',theme:'blue',layout:'wide',action:'Compare measurements',
  description:'Compare two measurements per sample and flag differences beyond the limit you set.',
  fields:[
    {id:'source',label:'Paired measurements CSV',kind:'area',rows:7,file:'.csv',help:'Use Sample, Reference, and Comparison columns.'},
    {id:'limit',label:'Maximum absolute difference',initial:'0.2'},
    {id:'units',label:'Measurement units (optional)'}
  ],
  sample:{source:'Sample,Reference,Comparison\nP1,10.2,10.3\nP2,12.1,12.1\nP3,12.9,12.65\nP4,14.4,14.7',limit:'0.2',units:'mm'},solve
};
