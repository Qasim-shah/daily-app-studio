export function solve({count,binding}) {
  const pages=Number(count);
  if (!Number.isInteger(pages) || pages<1 || pages>512) throw new Error('Enter a whole page count from 1 to 512.');
  const total=Math.ceil(pages/4)*4;
  const blank=total-pages;
  const printed=value=>value>pages?'Blank':value;
  const rows=[];
  for (let i=0;i<total/4;i++) {
    const front=[total-2*i,1+2*i];
    const back=[2+2*i,total-1-2*i];
    if (binding==='right') { front.reverse(); back.reverse(); }
    rows.push([i+1,'Front',...front.map(printed)],[i+1,'Back',...back.map(printed)]);
  }
  return {summary:total/4+' sheets · '+blank+' blank positions',
    note:'Sheet 1 is the outside sheet. Use the table to arrange left and right pages on each side.',
    columns:['Sheet','Side','Left page','Right page'],rows};
}

export const app = { ...{
  "slug": "book-fold",
  "title": "Book Fold",
  "theme": "blue",
  "action": "Plan booklet order",
  "description": "Lay out the page order for a saddle-fold booklet, including blank pages and duplex sides.",
  "fields": [
    {
      "id": "count",
      "label": "Number of document pages",
      "kind": "number"
    },
    {
      "id": "binding",
      "label": "Binding direction",
      "initial": "left",
      "options": [
        [
          "left",
          "Left-bound"
        ],
        [
          "right",
          "Right-bound"
        ]
      ]
    }
  ],
  "sample": {
    "count": "10",
    "binding": "left"
  }
}, solve };
