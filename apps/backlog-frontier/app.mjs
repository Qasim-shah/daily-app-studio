import {csvRows} from './common.mjs';
export function solve({input, cap = '', report}) {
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
  const limit = cap.trim() ? Number(cap) : Infinity;
  if (cap.trim() && (!Number.isFinite(limit) || limit < 0)) throw new Error('Enter a nonnegative effort limit or leave it empty.');
  const feasible = ordered.filter(item => item.effort <= limit);
  const best = feasible.slice().sort((a,b) => b.impact - a.impact || a.effort - b.effort)[0];
  const plan = {
    facts: [['Within limit', feasible.length], ['Over limit', items.length - feasible.length], ['Best impact', best?.impact ?? '—']],
    advice: !best ? 'No single item fits the limit. Try a higher effort limit.'
      : 'Highest impact within the limit · ' + best.name + '. Ties favor lower effort, then input order.'
  };
  if (report === 'detail') {
    const options = ordered.map(({name, effort, impact}) => [
      name, impact, effort, cap.trim() ? Number((limit - effort).toPrecision(12)) : '—',
      effort > limit ? 'Over limit' : impact === best.impact && effort === best.effort ? 'Best fit' : 'Within limit'
    ]);
    return {
      summary: 'Items within the effort limit · ' + feasible.length + ' of ' + items.length, plan,
      note: 'This compares one item at a time. Negative headroom is the extra effort needed.',
      columns: ['Item','Impact','Effort','Headroom','Status'], rows: options
    };
  }
  return {plan, summary:items.length+' items · '+rows.filter(row=>row[3]==='Tradeoff candidate').length+' tradeoff candidates',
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
    },
    { id: 'cap', label: 'Effort limit per item (optional)', wide: true, help: 'Leave blank for unlimited effort. The frontier still shows every item.' },
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Tradeoff frontier'], ['detail', 'Effort comparison']] }
  ],
  "sample": {
    "input": "Export,9,4\nSearch,7,2\nPolish,6,5\nLabels,4,1"
  }
}, solve };
