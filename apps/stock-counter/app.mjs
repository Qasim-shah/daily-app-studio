import {table,columnIndex} from './common.mjs';
export async function solve({input}) {
  const base=table(input,'Inventory CSV');
  if (!base.rows.length||base.rows.length>150) throw new Error('Use 1 to 150 inventory items.');
  const cols=['SKU','Name','Expected'].map(name=>columnIndex(base.columns,name));
  const seen=new Set();
  const records=base.rows.map(row=>{
    const [sku,label,value]=cols.map(index=>row[index].trim());
    if (!sku||!label||seen.has(sku)||!/^\d{1,7}$/.test(value)||Number(value)>1_000_000) throw new Error('Every item needs a unique SKU, name, and expected count up to 1,000,000.');
    seen.add(sku);
    return [sku,label,Number(value)];
  });
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(records)));
  const key='app-studio.stock-counter.'+Array.from(new Uint8Array(hash),part=>part.toString(16).padStart(2,'0')).join('');
  return {summary:records.length+' items ready to count',note:'Filter to discrepancies or uncounted items. Reopen the same inventory to resume saved counts.',
    inventory:{records,key}};
}

export const app = { ...{
  "slug": "stock-counter",
  "title": "Stock Counter",
  "theme": "blue",
  "action": "Open counting sheet",
  "description": "Count stock against an inventory CSV and export discrepancies when you finish.",
  "fields": [
    {
      "id": "input",
      "label": "Inventory CSV",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use SKU, Name, and Expected as the column headers."
    }
  ],
  "sample": {
    "input": "SKU,Name,Expected\nA01,Marker,7\nC03,Tape,3"
  }
}, solve };
