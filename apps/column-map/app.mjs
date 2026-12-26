import { table, csvRows, columnIndex } from './common.mjs';
export function solve({input,mapping,remaining="drop"}) {
  const {columns,rows}=table(input,'Source CSV');
  const picks=csvRows(mapping);
  if (picks.length>100) throw new Error('Use up to 100 column rules.');
  const names=new Set();
  const rules=picks.map(([from,to,...extra])=>{
    if (!to?.trim()||extra.length||names.has(to.trim())) throw new Error('Use a unique destination name on each rule.');
    names.add(to.trim());
    return [columnIndex(columns,from.trim()),to.trim()];
  });
  const used = new Set(rules.map(([i]) => i));
  const other = columns.map((name,i)=>[i,name]).filter(([i])=>!used.has(i));
  if (remaining === 'keep') {
    for (const [i,name] of other) {
      if (names.has(name)) throw new Error('An unmapped column already uses the name '+name+'. Choose a different destination.');
      rules.push([i,name]);
    }
  }
  const detail = other.length + (other.length===1 ? ' unlisted column' : ' unlisted columns') + (remaining==='keep' ? ' appended.' : ' left out.');
  return {summary:rows.length+' rows · '+rules.length+' mapped columns',
    note:'Mapped fields follow your rule order. '+detail,
    columns:rules.map(rule=>rule[1]),rows:rows.map(row=>rules.map(([index])=>row[index]))};
}

export const app = { ...{
  "slug": "column-map",
  "title": "Column Map",
  "theme": "blue",
  "action": "Remap columns",
  "description": "Prepare a CSV for another system by choosing, renaming, and ordering its columns.",
  "fields": [
    {
      "id": "input",
      "label": "Source CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "mapping",
      "label": "Column rules",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One source header and destination header per line, in export order."
    },
    {
      "id": "remaining",
      "label": "Unlisted columns",
      "initial": "drop",
      "options": [
        [
          "drop",
          "Leave out"
        ],
        [
          "keep",
          "Append after mapped columns"
        ]
      ]
    }
  ],
  "sample": {
    "input": "client,code,working note\nElm,0003,draft\nOak,0004,check",
    "mapping": "code,Customer key\nclient,Account",
    "remaining": "drop"
  },
  "layout": "wide"
}, solve };
