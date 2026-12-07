import {table,columnIndex} from './common.mjs';
function random(seed) {
  let state=2166136261;
  for (const char of seed) state=Math.imul(state^char.codePointAt(0),16777619)>>>0;
  return ()=>{
    state=(1664525*state+1013904223)>>>0;
    return state/4294967296;
  };
}
export function solve({input,group,size,seed}) {
  const data=table(input,'Records CSV');
  const field=columnIndex(data.columns,group.trim());
  const wanted=Number(size);
  if (!Number.isInteger(wanted)||wanted<1||wanted>data.rows.length||!seed.trim()||seed.length>100) throw new Error('Enter a sample size within the data and a seed of up to 100 characters.');
  const groups=new Map();
  for (const row of data.rows) {
    if (!row[field].trim()) throw new Error('Every record needs a group value.');
    if (!groups.has(row[field])) groups.set(row[field],[]);
    groups.get(row[field]).push(row);
  }
  const allocations=[...groups.values()].map(rows=>{
    const exact=rows.length*wanted/data.rows.length;
    return {rows,quota:Math.floor(exact),extra:exact%1};
  });
  let left=wanted-allocations.reduce((sum,group)=>sum+group.quota,0);
  const order=allocations.slice().sort((a,b)=>b.extra-a.extra);
  for (const allocation of order) if (left>0) { allocation.quota++; left--; }
  const next=random(seed);
  const rows=allocations.flatMap(({rows,quota})=>{
    const available=rows.slice();
    for (let i=available.length-1;i>0;i--) {
      const j=Math.floor(next()*(i+1));
      [available[i],available[j]]=[available[j],available[i]];
    }
    return available.slice(0,quota);
  });
  return {summary:rows.length+' records selected · '+groups.size+' groups',
    note:'The same file order, seed and sample size give the same draw. Very small groups can receive zero slots.',
    columns:data.columns,rows};
}

export const app = { ...{
  "slug": "review-sample",
  "title": "Review Sample",
  "theme": "green",
  "action": "Draw audit sample",
  "description": "Draw a reproducible sample from a CSV while keeping each group’s share approximately proportional.",
  "fields": [
    {
      "id": "input",
      "label": "Records CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "group",
      "label": "Group column",
      "initial": "Team"
    },
    {
      "id": "size",
      "label": "Sample size",
      "kind": "number"
    },
    {
      "id": "seed",
      "label": "Reproduction seed",
      "initial": "review"
    }
  ],
  "sample": {
    "input": "Record,Team\nA,North\nB,North\nC,North\nD,South\nE,South\nF,South",
    "group": "Team",
    "size": "4",
    "seed": "demo"
  }
}, solve };
