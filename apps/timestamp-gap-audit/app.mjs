import { columnIndex,csv,table } from './common.mjs';

function parse(value) {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) return NaN;
  const day=value.slice(0,10);
  const calendar=Date.parse(day+'T00:00:00Z');
  if (!Number.isFinite(calendar)||new Date(calendar).toISOString().slice(0,10)!==day) return NaN;
  return Date.parse(value);
}
export function solve({ source,interval,slack }) {
  const step=Number(interval)*1000,error=Number(slack);
  if (!interval.trim() || !slack.trim() || !Number.isSafeInteger(step) || step<1 || step>86_400_000 ||
      !Number.isSafeInteger(error) || error<0 || error*2>=step) {
    throw new Error('Use a positive interval up to a day and a tolerance below half an interval.');
  }
  const data=table(source,'The samples CSV');
  const stamp=columnIndex(data.columns,'Timestamp');
  if (data.rows.length<2) throw new Error('Enter at least two timestamps.');
  const observed=data.rows.map((row,index)=>{
    const time=parse(row[stamp].trim());
    if (!Number.isFinite(time)) throw new Error('Use an ISO timestamp with an explicit offset on record '+(index+2)+'.');
    return {time,record:index+2};
  }).sort((a,b)=>a.time-b.time);
  const base=observed[0].time;
  const values=[];
  const used=new Set();
  let duplicate=0,off=0,gaps=0,prior=0;
  const at=slot=>new Date(base+slot*step).toISOString();
  for (const {time,record} of observed) {
    const slot=Math.round((time-base)/step);
    const instant=new Date(time).toISOString();
    const drift=time-base-slot*step;
    if (Math.abs(drift)>error) {
      values.push(['Off cadence',instant,at(slot),1,record,drift]);
      off++;
    } else if (used.has(slot)) {
      duplicate++;
      values.push(['Duplicate slot',instant,at(slot),1,record,drift]);
    } else {
      if (slot>prior+1) {
        const missing=slot-prior-1;
        gaps+=missing;
        values.push(['Missing slots',at(prior+1),at(slot-1),missing,'—','—']);
      }
      used.add(slot);
      prior=slot;
    }
  }
  const columns=['Finding','Observed time or missing start (UTC)','Expected time or missing end (UTC)','Count','CSV record','Offset (ms)'];
  return {
    summary:gaps+' missing slots · '+duplicate+(duplicate===1?' duplicate':' duplicates')+' · '+off+' off cadence',
    note:'The grid begins at the earliest timestamp. Missing slots are counted between accepted observations.',
    columns,rows:values,artifact:{extension:'csv',body:csv([columns,...values]),type:'text/csv;charset=utf-8'}
  };
}

export const app={
  slug:'timestamp-gap-audit',title:'Timestamp Gap Audit',theme:'ink',layout:'wide',action:'Audit sampling cadence',
  description:'Find absent, duplicate and off-cadence readings in a regularly sampled timestamp export.',
  fields:[
    {id:'source',label:'Sample timestamps CSV',kind:'area',rows:8,file:'.csv',help:'Include a Timestamp column with seconds and Z or a numeric offset.'},
    {id:'interval',label:'Expected interval (seconds)',initial:'60'},
    {id:'slack',label:'Allowed timing error (ms)',kind:'number',initial:'250'}
  ],
  sample:{interval:'60',slack:'250',
    source:'Timestamp\n2026-12-14T12:00:00Z\n2026-12-14T12:01:00.120Z\n2026-12-14T12:01:00.200Z\n2026-12-14T12:02:02Z\n2026-12-14T12:04:00Z'},
  solve
};
