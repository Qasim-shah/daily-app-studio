import {table,columnIndex} from './common.mjs';
export function solve({input,lookup,key,copy,match="exact"}) {
  const base=table(input,'Base CSV'), ref=table(lookup,'Lookup CSV');
  const left=columnIndex(base.columns,key.trim()),right=columnIndex(ref.columns,key.trim());
  const fields=copy.split(',').map(s=>s.trim()).filter(Boolean);
  const columns=[...base.columns,...fields,'Lookup result'];
  if (!fields.length||new Set(columns).size!==columns.length) throw new Error('Choose lookup fields whose names are unique in the combined table.');
  const indices=fields.map(name=>columnIndex(ref.columns,name));
  const normalize = id => match==='fold' ? id.trim().normalize('NFC').toLowerCase() : id;
  const map=new Map();
  for (const row of ref.rows) {
    const id=normalize(row[right]);
    if (!id.trim()||map.has(id)) throw new Error('Lookup keys must be present and unique. Check '+(id||'the blank key')+'.');
    map.set(id,row);
  }
  let matched=0;
  const rows=base.rows.map(row=>{
    const match=map.get(normalize(row[left]));
    if (match) matched++;
    return [...row,...indices.map(i=>match?.[i]??''),match?'Matched':'Unmatched'];
  });
  return {summary:matched+' matched · '+(rows.length-matched)+' unmatched',note:(match==='fold'?'Matching ignores case and outer spaces.':'Keys match as exact text.')+' Original key values and base row order are preserved.',columns,rows};
}

export const app = { ...{
  "slug": "lookup-fill",
  "title": "Lookup Fill",
  "theme": "green",
  "action": "Fill from lookup",
  "description": "Add reference fields to a CSV while retaining unmatched records for review.",
  "fields": [
    {
      "id": "input",
      "label": "Base CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "lookup",
      "label": "Lookup CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "key",
      "label": "Shared key column",
      "initial": "id"
    },
    {
      "id": "copy",
      "label": "Lookup fields",
      "help": "Comma-separated header names to add."
    },
    {
      "id": "match",
      "label": "Key comparison",
      "initial": "exact",
      "options": [
        [
          "exact",
          "Exact text"
        ],
        [
          "fold",
          "Trim and ignore case"
        ]
      ]
    }
  ],
  "sample": {
    "input": "id,ticket\n001,Alpha\n002,Beta",
    "lookup": "id,region\n001,North\n003,South",
    "key": "id",
    "copy": "region",
    "match": "exact"
  },
  "layout": "wide"
}, solve };
