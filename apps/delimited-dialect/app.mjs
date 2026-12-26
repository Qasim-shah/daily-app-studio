import {csvRows,csv} from './common.mjs';
const delimiters={comma:',',semi:';',tab:'\t',pipe:'|'};
const names={comma:'comma',semi:'semicolon',tab:'tab',pipe:'pipe'};
function parsed(input,mode,strict=false) {
  let result;
  try {result=csvRows(input,delimiters[mode]);}
  catch (error) {if (strict) throw error;return null;}
  const width=result[0].length;
  if (result.some(row=>row.length!==width)||!strict&&(width<2||result.length<2)) {
    if (strict) throw new Error('Every row must contain the same number of fields.');
    return null;
  }
  return result;
}
export function solve({input,dialect,headings="first"}) {
  if (!input.trim()) throw new Error('Paste a delimited table or choose a file.');
  let choice=dialect,records;
  if (dialect==='auto') {
    const fits=Object.keys(delimiters).map(option=>[option,parsed(input,option)]).filter(item=>item[1]);
    if (fits.length!==1) throw new Error('Choose the separator explicitly for this input.');
    [choice,records]=fits[0];
  } else {
    if (!Object.hasOwn(delimiters,choice)) throw new Error('Choose a supported separator.');
    records=parsed(input,choice,true);
  }
  if (headings==='create') records.unshift(records[0].map((_,i)=>'Column '+(i+1)));
  const [columns,...rows]=records;
  return {summary:rows.length+' rows · '+names[choice]+(dialect==='auto'?' detected':' selected'),
    note:(headings==='create'?'Generated headings keep the first record in your data.':'The first row supplies column headings.')+' Formula-like text is escaped in the spreadsheet export.',
    columns,rows,artifact:{extension:'csv',body:csv(records),type:'text/csv;charset=utf-8'}};
}

export const app = { ...{
  "slug": "delimited-dialect",
  "title": "Delimited Dialect",
  "theme": "blue",
  "action": "Convert to CSV",
  "description": "Convert a plain-text table with tabs, semicolons, commas, or pipes to spreadsheet-ready CSV.",
  "fields": [
    {
      "id": "input",
      "label": "Delimited input",
      "kind": "area",
      "file": ".txt,.tsv,.csv"
    },
    {
      "id": "dialect",
      "label": "Input separator",
      "initial": "auto",
      "options": [
        [
          "auto",
          "Detect separator"
        ],
        [
          "comma",
          "Comma"
        ],
        [
          "semi",
          "Semicolon"
        ],
        [
          "tab",
          "Tab"
        ],
        [
          "pipe",
          "Pipe"
        ]
      ]
    },
    {
      "id": "headings",
      "label": "Column headings",
      "initial": "first",
      "options": [
        [
          "first",
          "Use first row"
        ],
        [
          "create",
          "Generate headings and keep first row"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Name;Note\nCasey;\"Large; small\"\nJules;Ready",
    "dialect": "auto",
    "headings": "first"
  }
}, solve };
