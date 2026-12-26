import { csvRows } from './common.mjs';
function literal(value) {
  return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/[\\|\x60*_~[\]]/g,'\\$&').replace(/\r\n?|\n/g,'<br>');
}
export function solve({input,source,align}) {
  const [header,...rows]=csvRows(input,source==='tab'?'\t':',');
  if (header.some(name=>!name.trim()) || rows.some(row=>row.length!==header.length)) {
    throw new Error('Use a complete header and the same number of cells on every row.');
  }
  const divider=align==='right'?'---:':align==='center'?':---:':':---';
  const dividers = header.map((name,i)=>{
    if (align!=='auto') return divider;
    const cells = rows.map(row=>row[i].trim()).filter(Boolean);
    return cells.length && cells.every(value=>/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)%?$/.test(value)) ? '---:' : ':---';
  });
  const line=cells=>'| '+cells.join(' | ')+' |';
  const body=[line(header.map(literal)),line(dividers),...rows.map(row=>line(row.map(literal)))].join('\n')+'\n';
  return {summary:rows.length+' rows · '+header.length+' columns',columns:header,rows,preview:body,
    note:align==='auto'?'Numeric columns align right. Empty and mixed columns align left. See the Markdown preview for the alignment markers.':'',
    artifact:{extension:'md',body,type:'text/markdown;charset=utf-8'}};
}

export const app = { ...{
  "slug": "table-paste",
  "title": "Table Paste",
  "theme": "earth",
  "action": "Create Markdown table",
  "description": "Turn a pasted spreadsheet or delimited file into a Markdown table with safe literal cell text.",
  "fields": [
    {
      "id": "input",
      "label": "Table data",
      "kind": "area",
      "file": ".csv,.tsv,.txt"
    },
    {
      "id": "source",
      "label": "Input delimiter",
      "initial": "tab",
      "options": [
        [
          "tab",
          "Tab from a spreadsheet"
        ],
        [
          "comma",
          "Comma separated"
        ]
      ]
    },
    {
      "id": "align",
      "label": "Text alignment",
      "initial": "left",
      "options": [
        [
          "left",
          "Left"
        ],
        [
          "right",
          "Right"
        ],
        [
          "center",
          "Center"
        ],
        ["auto", "Right-align numeric columns"]
      ]
    }
  ],
  "sample": {
    "input": "Task\tNote\nReview\tDraft | copy\nShip\t\"Two\nlines\"",
    "source": "tab",
    "align": "left"
  }
}, solve };
