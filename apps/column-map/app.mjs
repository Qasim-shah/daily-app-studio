import { table, csvRows, columnIndex } from './common.mjs';
export function solve({input,mapping}) {
  const {columns,rows}=table(input,'Source CSV');
  const picks=csvRows(mapping);
  if (picks.length>100) throw new Error('Use up to 100 column rules.');
  const names=new Set();
  const rules=picks.map(([from,to,...extra])=>{
    if (!to?.trim()||extra.length||names.has(to.trim())) throw new Error('Use a unique destination name on each rule.');
    names.add(to.trim());
    return [columnIndex(columns,from.trim()),to.trim()];
  });
  return {summary:rows.length+' rows · '+rules.length+' mapped columns',
    note:'The output contains the mapped columns in the order of your rules.',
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
    }
  ],
  "sample": {
    "input": "client,code,working note\nElm,0003,draft\nOak,0004,check",
    "mapping": "code,Customer key\nclient,Account"
  },
  "layout": "wide"
}, solve };
