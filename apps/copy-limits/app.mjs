import {csvRows} from './common.mjs';
export function solve({input,maximum,unit,view="all"}) {
  const cap=Number(maximum);
  if (!Number.isInteger(cap)||cap<1||cap>1_000_000||!['characters','utf16','bytes'].includes(unit)) throw new Error('Set a whole-number text limit between 1 and 1,000,000.');
  const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  const encoder=new TextEncoder();
  if (!['all', 'over'].includes(view)) throw new Error('Choose a report view.');
  const rows=csvRows(input).map(([key,text,...extra],index)=>{
    if (!key.trim()||text===undefined||extra.length) throw new Error('Enter a name and text on line '+(index+1)+'.');
    let count = 0, boundary = 0;
    for (const {segment, index} of segmenter.segment(text)) {
      count += unit === 'characters' ? 1 : unit === 'utf16' ? segment.length : encoder.encode(segment).length;
      if (count <= cap) boundary = index + segment.length;
    }
    return [key, count, cap-count, count>cap?'Exceeds limit':'Fits', text.slice(0,boundary), text.slice(boundary)];
  });
  const over = rows.filter(row => row[2]<0);
  const worst = over.reduce((max, row) => Math.max(max, -row[2]), 0);
  const units = {characters:'graphemes', utf16:'UTF-16 units', bytes:'UTF-8 bytes'}[unit];
  return {
    summary: rows.length+' checked · '+over.length+' over the limit',
    plan: {facts:[['Within limit',rows.length-over.length],['Largest excess',worst],['Limit',cap]],
      gauge:['Fields that fit · '+(rows.length-over.length)+' of '+rows.length,rows.length-over.length,rows.length],
      advice: over.length ? 'Review the suggested splits before editing. The fitting prefix stops at the last whole character within the limit.' : 'All fields fit. No cuts needed.'},
    note: 'Counts use '+units+'. The original copy is unchanged. The CSV follows the selected view.',
    columns:['Field','Length','Remaining','Status','Fitting prefix','Overflow'],
    rows:view==='over'?over:rows
  };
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
    },
    {
      "id": "view",
      "label": "Report view",
      "initial": "all",
      "options": [
        [
          "all",
          "All fields"
        ],
        [
          "over",
          "Over limit only"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Title,Hello 👩‍👩‍👧‍👧\nSubtitle,Make it yours.",
    "maximum": "12",
    "unit": "characters",
    "view": "all"
  }
}, solve };
