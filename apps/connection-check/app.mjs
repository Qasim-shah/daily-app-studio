import {table,columnIndex} from './common.mjs';
function stamp(value) {
  const match=value.match(/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/i);
  if (!match) throw new Error('Use ISO timestamps with Z or an explicit offset.');
  const day=Date.parse(match[1]+'T00:00:00Z'),moment=Date.parse(value);
  if (!Number.isFinite(day)||!Number.isFinite(moment)||new Date(day).toISOString().slice(0,10)!==match[1]) throw new Error('An arrival or departure uses an invalid date.');
  return moment;
}
export function solve({input}) {
  const data=table(input,'Connections CSV');
  const cols=['Trip','Arrives','Departs','Minimum minutes'].map(name=>columnIndex(data.columns,name));
  let shortfalls=0;
  const rows=data.rows.map(row=>{
    const [label,arrive,leave,need]=cols.map(index=>row[index].trim());
    if (!label||!/^\d{1,4}$/.test(need)) throw new Error('Each row needs a trip name and a whole minimum transfer time.');
    const elapsed=(stamp(leave)-stamp(arrive))/60_000;
    const minimum=Number(need),delta=elapsed-minimum;
    if (delta<0) shortfalls++;
    const display=value=>Number(value.toFixed(2));
    return [label,display(elapsed),minimum,delta<0?'Short by '+display(-delta)+' min':display(delta)+' min spare'];
  });
  return {summary:rows.length+' connections · '+shortfalls+' below minimum',
    note:'Results compare the timetable values with the minimum you supplied.',
    columns:['Trip','Available minutes','Minimum minutes','Assessment'],rows};
}

export const app = { ...{
  "slug": "connection-check",
  "title": "Connection Check",
  "theme": "blue",
  "action": "Check transfer windows",
  "description": "Calculate transfer buffers from an itinerary with explicit time offsets and your own minimum times.",
  "fields": [
    {
      "id": "input",
      "label": "Connections CSV",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use Trip, Arrives, Departs, and Minimum minutes as headers."
    }
  ],
  "sample": {
    "input": "Trip,Arrives,Departs,Minimum minutes\nNight train,2026-12-07T23:40:00+01:00,2026-12-08T00:20:00+01:00,25\nDay train,2026-12-08T10:05:00+01:00,2026-12-08T10:18:00+01:00,20"
  }
}, solve };
