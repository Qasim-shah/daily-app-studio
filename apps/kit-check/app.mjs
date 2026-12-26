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
export function solve({kits,components,stock,view}) {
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
  const missing = rows.filter(row=>row[3]>0n).sort((a,b)=>a[3]===b[3]?a[0].localeCompare(b[0]):a[3]>b[3]?-1:1);
  const complete = rows.reduce((n,[,needed,available])=>{
    const runs = available / needed;
    return n === null || runs < n ? runs : n;
  },null);
  const plan = {
    facts:[['Part types',rows.length],['Short',short],['Full batches',String(complete)]],
    advice:short ? 'Largest shortage by unit count is ' + missing[0][0] + '. Check shared parts before ordering.' : 'Stock covers the requested mix. One batch includes every requested kit quantity.'
  };
  if (view === 'detail') return {
    plan,summary:short ? 'Replenishment list for one planned batch' : 'No replenishment needed.',
    note:'Quantity to add covers the combined shortage across all kits. No order is placed.',
    columns:['Part','Quantity to add','On hand','Combined need'],rows:missing.map(([part,need,onHand,add])=>[part,String(add),String(onHand),String(need)])
  };
  return {plan,summary:choices.size+' planned kits · '+short+(short===1?' part short':' parts short'),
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
    },
    {id:'view',label:'Parts report',initial:'all',options:[['all','All requirements'],['detail','Replenishment list']]}
  ],
  "sample": {
    "kits": "Starter,3\nWorkshop,2",
    "components": "Starter,Card,2\nStarter,Clip,3\nWorkshop,Card,4",
    "stock": "Card,12\nClip,12"
  },
  "layout": "wide"
}, solve };
