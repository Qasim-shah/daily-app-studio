import {table,columnIndex} from './common.mjs';
const plain=value=>value.replace(/[\x60*_[\]<>\\]/g,'\\$&').replace(/\s+/g,' ').trim();
export function solve({input}) {
  const data=table(input,'Event CSV');
  const cols=['Time','Source','Event'].map(name=>columnIndex(data.columns,name));
  const events=new Map();
  let duplicates=0;
  for (const row of data.rows) {
    const [time,source,event]=cols.map(index=>row[index].trim());
    const shape=time.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/);
    const value=Date.parse(time),day=shape?Date.parse(shape[1]+'T00:00:00Z'):NaN;
    if (!shape||!Number.isFinite(value)||!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==shape[1]||!source||!event) throw new Error('Every row needs a checked ISO timestamp, source and event note.');
    const key=JSON.stringify([value,source,event]);
    if (events.has(key)) duplicates++;
    else events.set(key,{value,source,event});
  }
  const sorted=[...events.values()].sort((a,b)=>a.value-b.value);
  const rows=sorted.map(({value,source,event})=>[new Date(value).toISOString().replace('T',' ').replace('.000',''),source,event]);
  const body='# Incident timeline\n\n'+rows.map(([time,source,event])=>'- '+time+' · '+plain(source)+' · '+plain(event)).join('\n')+'\n';
  return {summary:rows.length+' events ordered · '+duplicates+(duplicates===1?' duplicate removed':' duplicates removed'),
    columns:['UTC time','Source','Event'],rows,artifact:{extension:'md',body,type:'text/markdown;charset=utf-8'}};
}

export const app = { ...{
  "slug": "incident-line",
  "title": "Incident Line",
  "theme": "ink",
  "action": "Build event timeline",
  "description": "Combine timestamped service notes into a chronological incident timeline for handoff.",
  "fields": [
    {
      "id": "input",
      "label": "Event CSV",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use Time, Source, and Event headers. Use ISO timestamps with an explicit offset."
    }
  ],
  "sample": {
    "input": "Time,Source,Event\n2026-12-07T08:03:00-05:00,Status,Service restored\n2026-12-07T13:00:00Z,Support,Reports arrive\n2026-12-07T13:00:00Z,Support,Reports arrive"
  }
}, solve };
