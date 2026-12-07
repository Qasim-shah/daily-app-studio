import {csvRows} from './common.mjs';
const day=86_400_000;
export function solve({anchor,crops}) {
  const origin=Date.parse(anchor+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor)||!Number.isFinite(origin)||new Date(origin).toISOString().slice(0,10)!==anchor) throw new Error('Choose a valid reference date.');
  const source=csvRows(crops),rows=[];
  const names=new Set();
  for (const [raw,offset,count,spacing,...extra] of source) {
    const name=raw.trim(),start=Number(offset),repeats=Number(count),gap=Number(spacing);
    if (!name||extra.length||!offset?.trim()||names.has(name)||![start,repeats,gap].every(Number.isInteger)||Math.abs(start)>365||repeats<1||repeats>20||gap<1||gap>90) throw new Error('Use a unique crop, an offset within one year, 1 to 20 sowings, and 1 to 90 days of spacing.');
    names.add(name);
    if (rows.length+repeats>1000) throw new Error('Use up to 1,000 planned sowings.');
    for (let i=0;i<repeats;i++) {
      const delta=start+i*gap;
      const date=new Date(origin+delta*day).toISOString().slice(0,10);
      rows.push([date,name,i+1,delta]);
    }
  }
  rows.sort((a,b)=>a[0].localeCompare(b[0]));
  return {summary:rows.length+' sowings · '+names.size+' crops',note:'Dates use the frost date and crop offsets you entered.',
    columns:['Sow on','Crop','Sowing number','Days from reference'],rows};
}

export const app = { ...{
  "slug": "seed-calendar",
  "title": "Seed Calendar",
  "theme": "green",
  "action": "Plan sowing dates",
  "description": "Turn your chosen frost date and planting offsets into a succession calendar.",
  "fields": [
    {
      "id": "anchor",
      "label": "Reference frost date",
      "kind": "date"
    },
    {
      "id": "crops",
      "label": "Sowing plan",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One crop, day offset, number of sowings, and spacing in days per line. Negative offsets start earlier."
    }
  ],
  "sample": {
    "anchor": "2027-05-15",
    "crops": "Basil,-42,3,14\nLettuce,-28,1,7"
  }
}, solve };
