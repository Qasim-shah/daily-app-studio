import {csvRows} from './common.mjs';
export function solve({input}) {
  const data=csvRows(input);
  if (data.length>500) throw new Error('Use up to 500 backlog items.');
  const names=new Set();
  const items=data.map(([text,value,cost,...extra])=>{
    const name=text.trim(),impact=Number(value),effort=Number(cost);
    if (!name||extra.length||names.has(name)||!value?.trim()||!cost?.trim()||![impact,effort].every(n=>Number.isFinite(n)&&n>=0)) throw new Error('Use unique item names with nonnegative impact and effort.');
    names.add(name);
    return {name,impact,effort};
  });
  const ordered=items.slice().sort((a,b)=>a.effort-b.effort||b.impact-a.impact);
  const rows=items.map(item=>{
    const stronger=ordered.find(other=>other.impact>=item.impact&&other.effort<=item.effort&&(other.impact>item.impact||other.effort<item.effort));
    return [item.name,item.impact,item.effort,stronger?'Outperformed':'Tradeoff candidate',stronger?.name||''];
  });
  return {summary:items.length+' items · '+rows.filter(row=>row[3]==='Tradeoff candidate').length+' tradeoff candidates',
    note:'An item is outperformed when another has at least as much impact with at most as much effort and improves one of those measures.',
    columns:['Item','Impact','Effort','Status','Outperformed by'],rows};
}

export const app = { ...{
  "slug": "backlog-frontier",
  "title": "Backlog Frontier",
  "theme": "plum",
  "action": "Find the tradeoff frontier",
  "description": "Identify backlog items that trade off impact and effort, and see which are outperformed on both.",
  "fields": [
    {
      "id": "input",
      "label": "Backlog items",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One item name, impact score, and effort estimate per line."
    }
  ],
  "sample": {
    "input": "Export,9,4\nSearch,7,2\nPolish,6,5\nLabels,4,1"
  }
}, solve };
