import {table,columnIndex} from './common.mjs';
function random(seed) {
  let state=2166136261;
  for (const char of seed) state=Math.imul(state^char.codePointAt(0),16777619)>>>0;
  return ()=>{
    state=(1664525*state+1013904223)>>>0;
    return state/4294967296;
  };
}
export function solve({input,group,size,seed,coverage='proportional',report='sample'}) {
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
  const reserve = coverage === 'each' ? 1 : 0;
  if (reserve && wanted < groups.size) throw new Error('To cover all groups, request at least ' + groups.size + ' records.');
  const remaining = wanted - reserve * groups.size;
  const availableCount = data.rows.length - reserve * groups.size;
  const allocations = [...groups].map(([name, rows]) => {
    // Keep the original proportional draw stable for previously saved seeds.
    const exact = availableCount ? (rows.length - reserve) * remaining / availableCount : 0;
    return { name, rows, quota: reserve + Math.floor(exact), extra: exact % 1 };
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
  const covered = allocations.filter(a => a.quota).length;
  const allocation = report === 'groups';
  const audit = allocations.map(({name, rows, quota}) => [
    name, rows.length, quota, rows.length - quota, (100 * quota / rows.length).toFixed(2), quota ? 'Included' : 'No draw'
  ]);
  return {
    plan: {
      facts: [['Selected', rows.length], ['Groups covered', covered], ['Groups missed', groups.size - covered]],
      gauge: ['Coverage · ' + covered + ' of ' + groups.size + ' groups', covered, groups.size],
      advice: reserve ? 'One place goes to each group. Remaining places are proportional to the records left in each group. This changes sampling fractions.'
        : covered < groups.size ? 'Some groups received no places. Choose one per group if your review requires full coverage.'
        : 'Every group is represented. Check the allocation report for sampling fractions.'
    },
    summary:rows.length+' records selected · '+groups.size+' groups',
    note:'Keep the file order, seed, coverage setting and sample size unchanged to reproduce the draw.',
    columns: allocation ? ['Group','Available','Selected','Remaining','Sampled (%)','Status'] : data.columns,
    rows: allocation ? audit : rows };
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
    },
    { "id": "coverage", "label": "Coverage", "initial": "proportional", "wide": true,
      "options": [["proportional","Proportional"],["each","At least one per group"]] },
    { "id": "report", "label": "Report", "initial": "sample", "wide": true,
      "options": [["sample","Selected records"],["groups","Group allocation"]] }
  ],
  "sample": {
    "input": "Record,Team\nA,North\nB,North\nC,North\nD,South\nE,South\nF,South",
    "group": "Team",
    "size": "4",
    "seed": "demo"
  }
}, solve };
