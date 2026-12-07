import {csvRows} from './common.mjs';
export function solve({input,skip,prefix}) {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(prefix)) throw new Error('Use a SKU prefix beginning with a letter and containing up to 32 letters, digits, underscores or hyphens.');
  const names=new Set(['SKU']);
  let count=1;
  const axes=csvRows(input).map(([raw,choices,...extra])=>{
    const axis=raw.trim(),values=choices?.split('|').map(value=>value.trim())||[];
    if (!axis||names.has(axis)||extra.length||!values.length||values.some(value=>!value)||new Set(values).size!==values.length) throw new Error('Use distinct axis names and unique values for each option.');
    names.add(axis);
    count*=values.length;
    if (count>5000||names.size>9) throw new Error('Use up to eight option axes and 5,000 potential combinations.');
    return values;
  });
  const excluded=new Set();
  for (const line of skip.split(/\r?\n/).filter(s=>s.trim())) {
    const values=line.split('|').map(value=>value.trim());
    if (values.length!==axes.length||values.some((value,index)=>!axes[index].includes(value))) throw new Error('Every skipped combination must use one defined value from each option axis.');
    excluded.add(JSON.stringify(values));
  }
  let choices=[[]];
  for (const values of axes) choices=choices.flatMap(row=>values.map(value=>[...row,value]));
  const rows=choices.filter(row=>!excluded.has(JSON.stringify(row))).map((row,index)=>[prefix+'-'+String(index+1).padStart(3,'0'),...row]);
  return {summary:rows.length+' variant rows · '+excluded.size+' excluded',
    note:'Draft SKUs follow the order of the generated rows.',columns:[...names],rows};
}

export const app = { ...{
  "slug": "variant-grid",
  "title": "Variant Grid",
  "theme": "green",
  "action": "Generate variant rows",
  "description": "Build a reviewable CSV of product option combinations with consistent draft SKU identifiers.",
  "fields": [
    {
      "id": "input",
      "label": "Option axes",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One option name and values separated by | per line."
    },
    {
      "id": "skip",
      "label": "Skipped combinations",
      "kind": "area",
      "file": ".txt",
      "help": "Optional. List each full combination in axis order, separated by |."
    },
    {
      "id": "prefix",
      "label": "SKU prefix",
      "initial": "ITEM"
    }
  ],
  "sample": {
    "input": "Color,Navy|Cream\nSize,S|M",
    "skip": "Navy|S",
    "prefix": "TOTE"
  },
  "layout": "wide"
}, solve };
