import {csvRows} from './common.mjs';
export function solve({input}) {
  const fields=csvRows(input);
  if (fields.length>300) throw new Error('Use up to 300 fields.');
  const seen=new Set();
  const rows=fields.flatMap(([raw,l,h,...extra])=>{
    const field=raw.trim(),start=Number(l),end=Number(h);
    if (!field||seen.has(field)||extra.length||![l,h].every(value=>/^-?\d{1,12}$/.test(value?.trim()))||start>end) {
      throw new Error('Use unique field names and ordered integer bounds.');
    }
    seen.add(field);
    const values=[...new Set([start-1,start,start+1,end-1,end,end+1])].sort((a,b)=>a-b);
    return values.map(value=>[field,value,value<start?'Reject: below minimum':value>end?'Reject: above maximum':'Accept']);
  });
  return {summary:rows.length+' test cases · '+fields.length+' fields',
    note:'Cases cover each stated boundary and its neighbors, with duplicates removed for narrow ranges.',
    columns:['Field','Test input','Expected result'],rows};
}

export const app = { ...{
  "slug": "boundary-cases",
  "title": "Boundary Cases",
  "theme": "ink",
  "action": "Generate test rows",
  "description": "Generate integer test cases just inside, on, and just outside inclusive field limits.",
  "fields": [
    {
      "id": "input",
      "label": "Field bounds",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One field name and its lower and upper integer limits per line."
    }
  ],
  "sample": {
    "input": "Items,1,5\nSeats,3,3"
  }
}, solve };
