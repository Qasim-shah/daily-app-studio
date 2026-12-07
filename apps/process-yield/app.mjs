import {csvRows} from './common.mjs';
export function solve({input}) {
  let product=1;
  const seen=new Set();
  const rate=value=>(100*value).toFixed(2)+'%';
  const rows=csvRows(input).map(([label,count,accepted,...extra])=>{
    const name=label.trim(),total=Number(count),good=Number(accepted);
    if (!name||extra.length||seen.has(name)||!/^\d+$/.test(count?.trim())||!/^\d+$/.test(accepted?.trim())||
        !Number.isSafeInteger(total)||!Number.isSafeInteger(good)||total<1||good>total) throw new Error('Each stage needs a unique name and whole counts with accepted no higher than entering.');
    seen.add(name);
    product*=good/total;
    return [name,total,good,total-good,rate(good/total)];
  });
  return {summary:rows.length+' stages · '+rate(product)+' combined yield',
    note:'Combined yield multiplies the stage rates. Use consistent first-pass measurements for the same process.',
    columns:['Stage','Entering','Accepted','Not accepted','Stage yield'],rows};
}

export const app = { ...{
  "slug": "process-yield",
  "title": "Process Yield",
  "theme": "blue",
  "action": "Calculate stage yields",
  "description": "Compare first-pass acceptance across process stages and review a combined yield estimate.",
  "fields": [
    {
      "id": "input",
      "label": "Process counts",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One stage, units entering, and first-pass units accepted per line."
    }
  ],
  "sample": {
    "input": "Cutting,100,94\nAssembly,94,90"
  }
}, solve };
