import {csvRows} from './common.mjs';
function integer(text,minimum) {
  if (!/^\d{1,6}$/.test(text?.trim())||Number(text)<minimum) throw new Error('Use whole quantities within the supported range.');
  return BigInt(text.trim());
}
function quantities(input,minimum) {
  const totals=new Map();
  for (const [raw,count,...extra] of csvRows(input)) {
    const name=raw.trim();
    if (!name||extra.length||totals.has(name)) throw new Error('Use one line per named item.');
    totals.set(name,integer(count,minimum));
  }
  return totals;
}
export function solve({kits,components,stock}) {
  const choices=quantities(kits,1),inventory=quantities(stock,0);
  const requirements=new Map(),defined=new Set();
  for (const [raw,partText,units,...extra] of csvRows(components)) {
    const kit=raw.trim(),part=partText?.trim();
    if (!part||extra.length) throw new Error('Enter a kit name, part name and quantity on every component line.');
    const amount=integer(units,1);
    if (!choices.has(kit)) continue;
    defined.add(kit);
    requirements.set(part,(requirements.get(part)||0n)+amount*choices.get(kit));
  }
  for (const kit of choices.keys()) if (!defined.has(kit)) throw new Error('No components listed for '+kit+'.');
  const rows=[...requirements].map(([part,needed])=>{
    const available=inventory.get(part)||0n;
    const deficit=needed>available?needed-available:0n;
    return [part,needed,available,deficit,deficit?'Short '+deficit:'In stock'];
  });
  const short=rows.filter(row=>row[3]>0n).length;
  return {summary:choices.size+' planned kits · '+short+(short===1?' part short':' parts short'),
    note:'Part names match exactly. Parts absent from the stock list have an available count of zero.',
    columns:['Part','Required','Available','Shortfall','Result'],rows};
}

export const app = { ...{
  "slug": "kit-check",
  "title": "Kit Check",
  "theme": "earth",
  "action": "Calculate part needs",
  "description": "Multiply kit component lists by planned quantities and compare the totals with stock.",
  "fields": [
    {
      "id": "kits",
      "label": "Kits to build",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One kit name and build quantity per line."
    },
    {
      "id": "components",
      "label": "Kit components",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One kit, part, and units per kit per line."
    },
    {
      "id": "stock",
      "label": "On-hand parts",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One part and current quantity per line."
    }
  ],
  "sample": {
    "kits": "Starter,3\nWorkshop,2",
    "components": "Starter,Card,2\nStarter,Clip,3\nWorkshop,Card,4",
    "stock": "Card,12\nClip,12"
  },
  "layout": "wide"
}, solve };
