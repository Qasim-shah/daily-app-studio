import {csvRows} from './common.mjs';
export function solve({input,skip,prefix,view}) {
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
  const rows = [];
  const stable = view === 'detail';
  choices.forEach((row,index)=>{
    if (excluded.has(JSON.stringify(row))) return;
    const serial = (stable ? index : rows.length) + 1;
    rows.push([prefix+'-'+String(serial).padStart(3,'0'),...row]);
  });
  const plan = {
    facts:[['Possible',count],['Included',rows.length],['Reserved',stable ? excluded.size : 0]],
    gauge:['Included combinations',rows.length,count],
    advice:!rows.length ? 'All combinations are excluded. Remove a skipped row to include it.' : stable ?
      'Skipped numbers stay reserved. Keep the axes, values and their order unchanged when editing exclusions.' :
      'Sequential numbers close gaps. Choose reserved numbering to keep later SKUs unchanged when skipping a combination.'
  };
  if (stable) return {
    plan,summary:rows.length+' variants with reserved numbering',
    note:'Numbers come from the full grid before exclusions. Confirm draft codes before using them in a catalog.',
    columns:[...names],rows
  };
  return {plan,summary:rows.length+' variant rows · '+excluded.size+' excluded',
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
    },
    {id:'view',label:'SKU numbering',initial:'all',options:[['all','Sequential'],['detail','Reserve skipped numbers']]}
  ],
  "sample": {
    "input": "Color,Navy|Cream\nSize,S|M",
    "skip": "Navy|S",
    "prefix": "TOTE"
  },
  "layout": "wide"
}, solve };
