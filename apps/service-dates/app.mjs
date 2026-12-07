import {csvRows} from './common.mjs';
function stamp(date) {
  const value=Date.parse(date+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(value)||new Date(value).toISOString().slice(0,10)!==date) throw new Error('Use valid dates in YYYY-MM-DD form.');
  return value;
}
export function solve({input,reference,days}) {
  const anchor=stamp(reference),span=Number(days);
  if (!days.trim()||!Number.isInteger(span)||span<0||span>365) throw new Error('Choose a lookahead between 0 and 365 days.');
  let late=0,soon=0;
  const rows=csvRows(input).map(([raw,due,note='',...extra])=>{
    if (!raw.trim()||!due||extra.length) throw new Error('Each service item needs a name and date.');
    const delta=(stamp(due.trim())-anchor)/86_400_000;
    const status=delta<0?'Overdue':delta<=span?'Due soon':'Later';
    if (delta<0) late++;else if (delta<=span) soon++;
    return [raw.trim(),due.trim(),delta,status,note.trim()];
  }).sort((a,b)=>a[2]-b[2]);
  return {summary:late+' overdue · '+soon+' due soon',columns:['Item','Due date','Days from reference','Status','Note'],rows};
}

export const app = { ...{
  "slug": "service-dates",
  "title": "Service Dates",
  "theme": "green",
  "action": "Sort due items",
  "description": "Sort service or replacement dates into overdue, due soon, and later groups.",
  "fields": [
    {
      "id": "input",
      "label": "Service items",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One item, due date (YYYY-MM-DD), and optional note per line."
    },
    {
      "id": "reference",
      "label": "Reference date",
      "kind": "date"
    },
    {
      "id": "days",
      "label": "Days to look ahead",
      "kind": "number",
      "initial": "30"
    }
  ],
  "sample": {
    "input": "Filter,2026-12-01,Order replacement\nLight,2026-12-15,Check fixture\nCabinet,2027-01-20,Check hinges",
    "reference": "2026-12-07",
    "days": "14"
  }
}, solve };
