import {table,columnIndex} from './common.mjs';
export function solve({input,ids,series,blanks,selection="listed"}) {
  const data=table(input);
  const keys=ids.split(',').map(s=>s.trim()).filter(Boolean);
  const metrics=selection==='all' ? data.columns.filter(name=>!keys.includes(name)) : series.split(',').map(s=>s.trim()).filter(Boolean);
  const names=[...keys,...metrics];
  if (!keys.length||!metrics.length||new Set(names).size!==names.length||keys.includes('Measure')||keys.includes('Value')) {
    throw new Error('Choose distinct identifier and measure columns. Reserve Measure and Value for the output.');
  }
  const keyIndices=keys.map(name=>columnIndex(data.columns,name));
  const measureIndices=metrics.map(name=>columnIndex(data.columns,name));
  if (data.rows.length*metrics.length>50_000) throw new Error('This selection would exceed 50,000 observations.');
  if (data.rows.length*metrics.length*(keys.length+2)>1_000_000) throw new Error('Choose fewer columns or rows to stay within one million output cells.');
  const rows=[];
  for (const row of data.rows) {
    const fixed=keyIndices.map(i=>row[i]);
    for (const [index,column] of measureIndices.entries()) {
      if (blanks==='skip'&&!row[column].trim()) continue;
      rows.push([...fixed,metrics[index],row[column]]);
    }
  }
  return {summary:rows.length+' observations · '+metrics.length+' measures',
    note:(selection==='all'?'All non-identifier columns included in source order. ':'')+(data.rows.length*metrics.length-rows.length)+' blank values skipped.',
    columns:[...keys,'Measure','Value'],rows};
}

export const app = { ...{
  "slug": "series-unfold",
  "title": "Series Unfold",
  "theme": "berry",
  "action": "Stack columns into rows",
  "description": "Turn repeated measure columns into one series of observations for charts and imports.",
  "fields": [
    {
      "id": "input",
      "label": "Wide CSV",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "ids",
      "label": "Identifier columns",
      "initial": "id",
      "help": "Comma-separated columns to keep on every observation."
    },
    {
      "id": "series",
      "label": "Measure columns",
      "help": "Comma-separated columns in the order you want."
    },
    {
      "id": "blanks",
      "label": "Blank measures",
      "initial": "skip",
      "options": [
        [
          "skip",
          "Omit blank measures"
        ],
        [
          "keep",
          "Keep blank measures"
        ]
      ]
    },
    {
      "id": "selection",
      "label": "Measure selection",
      "initial": "listed",
      "options": [
        [
          "listed",
          "Use listed measures"
        ],
        [
          "all",
          "All columns except identifiers"
        ]
      ]
    }
  ],
  "sample": {
    "input": "id,January,February\nA,4,7\nB,,8",
    "ids": "id",
    "series": "January,February",
    "blanks": "skip",
    "selection": "listed"
  }
}, solve };
