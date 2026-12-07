import {csvRows} from './common.mjs';
function hours(text) {
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text?.trim())) throw new Error('Use nonnegative hours with up to two decimal places.');
  return Math.round(Number(text)*100);
}
const show=value=>String(value/100);
export function solve({people,jobs}) {
  const staff=new Map();
  for (const [raw,available,...rest] of csvRows(people)) {
    const name=raw.trim();
    if (!name||staff.has(name)||rest.length) throw new Error('Use one row per teammate.');
    staff.set(name,{available:hours(available),planned:0,tasks:0});
  }
  for (const [task,owner,planned,...extra] of csvRows(jobs)) {
    const person=staff.get(owner?.trim());
    if (!task.trim()||!person||extra.length) throw new Error('Each task needs a title and a known owner.');
    person.planned+=hours(planned);
    person.tasks++;
  }
  const rows=[...staff.entries()].map(([name,{available,planned}])=>{
    const spare=available-planned;
    return [name,show(available),show(planned),spare<0?'Over by '+show(-spare)+' h':show(spare)+' h available'];
  });
  const over=[...staff.values()].filter(x=>x.planned>x.available).length;
  return {summary:staff.size+' teammates · '+over+' over capacity',columns:['Teammate','Available hours','Planned hours','Result'],rows};
}

export const app = { ...{
  "slug": "load-check",
  "title": "Load Check",
  "theme": "blue",
  "action": "Review workload",
  "description": "Compare each teammate’s planned work against their available hours for a period.",
  "fields": [
    {
      "id": "people",
      "label": "Available hours",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One name and available hours per line."
    },
    {
      "id": "jobs",
      "label": "Planned tasks",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One task, owner, and number of hours per line."
    }
  ],
  "sample": {
    "people": "Amari,16\nLee,18",
    "jobs": "Review,Amari,6\nBuild,Amari,13\nSketch,Lee,9"
  },
  "layout": "wide"
}, solve };
