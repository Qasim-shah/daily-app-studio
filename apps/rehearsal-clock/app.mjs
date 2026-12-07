import {csvRows} from './common.mjs';
export function solve({input}) {
  const source=csvRows(input);
  if (source.length>60) throw new Error('Use up to 60 rehearsal stages.');
  let total=0;
  const timer=[];
  const rows=source.map(([name,seconds,...extra])=>{
    const value=Number(seconds);
    if (!name.trim()||extra.length||!Number.isInteger(value)||value<1||value>3600) throw new Error('Each stage needs a name and 1 to 3,600 seconds.');
    const start=total;
    total+=value;
    timer.push([name.trim(),value]);
    return [name.trim(),value,start];
  });
  return {summary:rows.length+' stages · '+total+' seconds total',timer,
    columns:['Stage','Duration in seconds','Starts after seconds'],rows};
}

export const app = { ...{
  "slug": "rehearsal-clock",
  "title": "Rehearsal Clock",
  "theme": "plum",
  "action": "Load rehearsal",
  "description": "Run a sequence of timed rehearsal stages with pause, resume, and an automatic handoff to the next stage.",
  "fields": [
    {
      "id": "input",
      "label": "Rehearsal stages",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One stage name and duration in whole seconds per line."
    }
  ],
  "sample": {
    "input": "Warmup,2\nPractice,3"
  }
}, solve };
