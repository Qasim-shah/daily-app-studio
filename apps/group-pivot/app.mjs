import {table,columnIndex} from './common.mjs';
export function solve({input,row,group,mode,value,totals="off"}) {
  const data=table(input);
  const left=columnIndex(data.columns,row.trim()), top=columnIndex(data.columns,group.trim());
  if (left===top) throw new Error('Choose two different grouping columns.');
  const amount=mode==='sum'?columnIndex(data.columns,value.trim()):-1;
  if (!data.rows.length) throw new Error('Enter at least one data record.');
  const scale=1_000_000_000n;
  const parse=raw=>{
    const match=raw.match(/^([+-]?)(\d{1,24})(?:\.(\d{1,9}))?$/) || raw.match(/^([+-]?)()(?:\.(\d{1,9}))$/);
    if (!match) return null;
    const magnitude=BigInt(match[2] || '0')*scale+BigInt((match[3]||'').padEnd(9,'0'));
    return match[1]==='-'?-magnitude:magnitude;
  };
  const format=number=>{
    const positive=number<0n?-number:number;
    const fraction=String(positive%scale).padStart(9,'0').replace(/0+$/,'');
    return (number<0n?'-':'')+String(positive/scale)+(fraction?'.'+fraction:'');
  };
  const axes=new Set();
  const buckets=new Map();
  for (const [index,record] of data.rows.entries()) {
    const a=record[left],b=record[top];
    const raw=amount<0?'1':record[amount].trim();
    const v=parse(raw);
    if (!a.trim()||!b.trim()) throw new Error('A group value is blank in record '+(index+2)+'.');
    if (v===null) throw new Error('Use plain decimal measures with up to 24 whole digits and nine decimal places. Check record '+(index+2)+'.');
    axes.add(b);
    if (!buckets.has(a)) buckets.set(a,new Map());
    if (axes.size>50||axes.size*buckets.size>10000) throw new Error('Use up to 50 output columns and 10,000 grid cells.');
    const bucket=buckets.get(a);
    bucket.set(b,(bucket.get(b)||0n)+v);
  }
  const headers=[...axes];
  const rows=[...buckets].map(([label,cells])=>[label,...headers.map(key=>format(cells.get(key)||0n))]);
  const groupCount = rows.length;
  if (totals==='on') {
    const unique = (base,taken) => {
      let label = base, index = 2;
      while (taken.has(label)) label = base+' '+index++;
      return label;
    };
    const sums = headers.map(()=>0n);
    let grand = 0n;
    for (const line of rows) {
      const cells = buckets.get(line[0]);
      let sum = 0n;
      headers.forEach((name,i)=>{
        const v = cells.get(name) || 0n;
        sums[i] += v;
        sum += v;
      });
      line.push(format(sum));
      grand += sum;
    }
    headers.push(unique('Row total',new Set([row.trim(),...headers])));
    rows.push([unique('Column total',buckets),...sums.map(format),format(grand)]);
  }
  return {summary:groupCount+' row groups · '+axes.size+' column groups',
    note:'Groups appear in input order. Empty combinations use zero.',columns:[row.trim(),...headers],rows};
}

export const app = { ...{
  "slug": "group-pivot",
  "title": "Group Pivot",
  "theme": "earth",
  "action": "Build pivot grid",
  "description": "Summarize a CSV by two categories and export the resulting counts or sums.",
  "fields": [
    {
      "id": "input",
      "label": "Source CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "row",
      "label": "Row field",
      "initial": "Branch"
    },
    {
      "id": "group",
      "label": "Column field",
      "initial": "Status"
    },
    {
      "id": "mode",
      "label": "Measure",
      "initial": "count",
      "options": [
        [
          "count",
          "Record count"
        ],
        [
          "sum",
          "Numeric sum"
        ]
      ]
    },
    {
      "id": "value",
      "label": "Sum field",
      "help": "Required only for numeric sum."
    },
    {
      "id": "totals",
      "label": "Totals",
      "initial": "off",
      "options": [
        [
          "off",
          "Groups only"
        ],
        [
          "on",
          "Include row, column and grand totals"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Branch,Status,Units\nEast,Open,2\nEast,Open,3\nWest,Closed,4",
    "row": "Branch",
    "group": "Status",
    "mode": "sum",
    "value": "Units",
    "totals": "off"
  }
}, solve };
