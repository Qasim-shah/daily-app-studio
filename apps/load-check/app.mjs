import {csvRows} from './common.mjs';
function hours(text) {
  if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(text?.trim())) throw new Error('Use nonnegative hours with up to two decimal places.');
  return Math.round(Number(text)*100);
}
const show=value=>String(value/100);
export function solve({people,jobs,view}) {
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
  const spare = [], excess = [];
  let room = 0, deficit = 0;
  for (const [name, person] of staff) {
    const delta = person.available - person.planned;
    if (delta > 0) { spare.push({name, remaining:delta}); room += delta; }
    if (delta < 0) { excess.push({name, remaining:-delta}); deficit -= delta; }
  }
  const plan = {
    facts: [['Over capacity',show(deficit)+' h'],['Spare time',show(room)+' h'],['Uncovered',show(Math.max(0,deficit-room))+' h']],
    advice: !over ? 'Every workload fits.' : room ? 'Review possible transfers before reassigning work. Confirm skills and availability first.' : 'No spare hours. Reduce scope or extend the period.'
  };
  if (view === 'balance') {
    const moves = [];
    let next = 0;
    for (const person of excess) {
      while (person.remaining && next < spare.length) {
        const recipient = spare[next];
        const amount = Math.min(person.remaining, recipient.remaining);
        moves.push([person.name,recipient.name,show(amount),'Transfer']);
        person.remaining -= amount;
        recipient.remaining -= amount;
        if (!recipient.remaining) next++;
      }
      if (person.remaining) moves.push([person.name,'',show(person.remaining),'Reschedule']);
    }
    return {
      plan, summary: show(Math.min(room,deficit))+' h could move within the team.',
      note: 'This scenario splits hours in roster order. Your assignments stay unchanged.',
      columns:['From','To','Hours','Suggested action'],rows:moves
    };
  }
  return {plan,summary:staff.size+' teammates · '+over+' over capacity',columns:['Teammate','Available hours','Planned hours','Result'],rows};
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
    },
    {id:'view',label:'Workload view',initial:'team',options:[['team','Team capacity'],['balance','Suggested transfers']]}
  ],
  "sample": {
    "people": "Amari,16\nLee,18",
    "jobs": "Review,Amari,6\nBuild,Amari,13\nSketch,Lee,9"
  },
  "layout": "wide"
}, solve };
