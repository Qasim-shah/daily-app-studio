export function solve({count,binding,side='both',order='forward'}) {
  const pages=Number(count);
  if (!Number.isInteger(pages) || pages<1 || pages>512) throw new Error('Enter a whole page count from 1 to 512.');
  const total=Math.ceil(pages/4)*4;
  const blank=total-pages;
  const printed=value=>value>pages?'Blank':value;
  if (!['both','front','back'].includes(side) || !['forward','reverse'].includes(order)) {
    throw new Error('Choose the sheet sides and feed order.');
  }
  const rows=[];
  for (let k=0;k<total/4;k++) {
    const i=order==='reverse'?total/4-1-k:k;
    const front=[total-2*i,1+2*i];
    const back=[2+2*i,total-1-2*i];
    if (binding==='right') { front.reverse(); back.reverse(); }
    if (side!=='back') rows.push([i+1,'Front',...front.map(printed)]);
    if (side!=='front') rows.push([i+1,'Back',...back.map(printed)]);
  }
  return {summary:total/4+(total===4?' sheet · ':' sheets · ')+blank+(blank===1?' blank in booklet':' blanks in booklet'),
    note:'Sheet 1 is the outside sheet. ' + (side==='both'?'Both sides':side==='front'?'Fronts only':'Backs only') +
      (order==='reverse'?', inside out.':', outside in.') + ' Test one sheet before reloading the stack.',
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
    },
    {
      "id": "side",
      "label": "Print pass",
      "initial": "both",
      "options": [["both","Both sides"],["front","Fronts only"],["back","Backs only"]]
    },
    {
      "id": "order",
      "label": "Sheet order",
      "initial": "forward",
      "options": [["forward","Outside in"],["reverse","Inside out"]]
    }
  ],
  "sample": {
    "count": "10",
    "binding": "left",
    "side": "both",
    "order": "forward"
  }
}, solve };
