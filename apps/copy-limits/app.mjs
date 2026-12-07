import {csvRows} from './common.mjs';
export function solve({input,maximum,unit}) {
  const cap=Number(maximum);
  if (!Number.isInteger(cap)||cap<1||cap>1_000_000||!['characters','utf16','bytes'].includes(unit)) throw new Error('Set a whole-number text limit between 1 and 1,000,000.');
  const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  const encoder=new TextEncoder();
  const rows=csvRows(input).map(([key,text,...extra],index)=>{
    if (!key.trim()||text===undefined||extra.length) throw new Error('Enter a name and text on line '+(index+1)+'.');
    let count;
    if (unit==='utf16') count=text.length;
    else if (unit==='bytes') count=encoder.encode(text).length;
    else {count=0;for (const ignored of segmenter.segment(text)) count++;}
    return [key,count,cap-count,count>cap?'Exceeds limit':'Fits'];
  });
  return {summary:rows.length+' fields · '+rows.filter(row=>row[2]<0).length+' exceeds limit',
    note:'Remaining values are measured using the selected counting method.',columns:['Field','Length','Remaining','Status'],rows};
}

export const app = { ...{
  "slug": "copy-limits",
  "title": "Copy Limits",
  "theme": "berry",
  "action": "Check copy lengths",
  "description": "Preflight text batches against a chosen grapheme, UTF-16, or UTF-8 limit.",
  "fields": [
    {
      "id": "input",
      "label": "Copy lines",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One field name and text value per line."
    },
    {
      "id": "maximum",
      "label": "Maximum length",
      "kind": "number",
      "initial": "80"
    },
    {
      "id": "unit",
      "label": "Counting method",
      "initial": "characters",
      "options": [
        [
          "characters",
          "Visible characters (graphemes)"
        ],
        [
          "utf16",
          "UTF-16 code units"
        ],
        [
          "bytes",
          "UTF-8 bytes"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Title,Hello 👩‍👩‍👧‍👧\nSubtitle,Make it yours.",
    "maximum": "12",
    "unit": "characters"
  }
}, solve };
