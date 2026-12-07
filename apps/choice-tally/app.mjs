import {table,columnIndex} from './common.mjs';
export function solve({input,column,divider}) {
  const data=table(input,'Survey CSV');
  const index=columnIndex(data.columns,column.trim());
  if (!data.rows.length) throw new Error('Enter at least one response row.');
  const delimiter={semi:';',comma:',',pipe:'|'}[divider];
  if (!delimiter) throw new Error('Choose the separator between selections.');
  const counts=new Map();
  let blank=0;
  for (const row of data.rows) {
    const unique=new Set(row[index].split(delimiter).map(s=>s.trim()).filter(Boolean));
    if (!unique.size) blank++;
    for (const choice of unique) counts.set(choice,(counts.get(choice)||0)+1);
  }
  const rows=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([label,count])=>[label,count,(100*count/data.rows.length).toFixed(1)+'%']);
  return {summary:data.rows.length+' responses · '+rows.length+' distinct options',
    note:blank+' blank responses. Percentages use every response row as the denominator.',columns:['Option','Responses','Share'],rows};
}

export const app = { ...{
  "slug": "choice-tally",
  "title": "Choice Tally",
  "theme": "plum",
  "action": "Tally selections",
  "description": "Summarize a checkbox question from a survey export, counting each option once per response.",
  "fields": [
    {
      "id": "input",
      "label": "Survey CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "column",
      "label": "Checkbox column",
      "initial": "Choices"
    },
    {
      "id": "divider",
      "label": "Separator inside each response",
      "initial": "semi",
      "options": [
        [
          "semi",
          "Semicolon"
        ],
        [
          "comma",
          "Comma"
        ],
        [
          "pipe",
          "Vertical bar"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Person,Choices\nA,Map;Walk\nB,Walk;Walk\nC,\nD,Map",
    "column": "Choices",
    "divider": "semi"
  }
}, solve };
