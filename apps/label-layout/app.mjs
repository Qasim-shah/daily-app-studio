import {csvRows,escapeHtml} from './common.mjs';
export function solve({labels,paper,width,height,margin,gap}) {
  const sheet=paper==='letter'?[215.9,279.4]:[210,297];
  const [w,h,m,g]=[width,height,margin,gap].map(Number);
  if ([w,h,m,g].some(n=>!Number.isFinite(n))||w<32||h<22||m<0||m>35||g<0||g>30) throw new Error('Use labels at least 32 × 22 mm and nonnegative margins and gaps.');
  const columns=Math.floor((sheet[0]-2*m+g)/(w+g)+1e-8);
  const levels=Math.floor((sheet[1]-2*m+g)/(h+g)+1e-8);
  if (columns<1||levels<1) throw new Error('A label does not fit inside the chosen page.');
  const input=csvRows(labels);
  if (input.length>500||input.some(row=>row.length>2||!row[0].trim()||row.some(cell=>cell.length>120))) throw new Error('Enter up to 500 labels with short headings and optional subtitles.');
  const count=columns*levels;
  const pages=Math.ceil(input.length/count);
  const groups=[];
  for (let i=0;i<input.length;i+=count) groups.push(input.slice(i,i+count));
  const cardstock=groups.map(group=>'<section>'+group.map(([title,sub])=>'<div><strong>'+escapeHtml(title)+'</strong>'+(sub?'<span>'+escapeHtml(sub)+'</span>':'')+'</div>').join('')+'</section>').join('\n');
  const css='@page{size:'+sheet[0]+'mm '+sheet[1]+'mm;margin:0}*{box-sizing:border-box}body{margin:0;font:10pt/1.3 system-ui,sans-serif}section{display:grid;grid-template-columns:repeat('+columns+','+w+'mm);grid-auto-rows:'+h+'mm;gap:'+g+'mm;padding:'+m+'mm;break-after:page}section:last-child{break-after:auto}section div{border:.2mm solid #666;padding:2mm;overflow:hidden;overflow-wrap:anywhere}strong,span{display:block}@media screen{section{border:1px solid #bbb;margin:1rem 0}}';
  const body='<!doctype html><html lang="en"><meta charset="utf-8"><title>Label Layout</title><style>'+css+'</style><body>'+cardstock+'</body></html>';
  return {summary:input.length+' labels · '+pages+(pages===1?' sheet':' sheets'),note:columns+' columns by '+levels+' rows per sheet. Review the downloaded file in print preview at actual size.',
    columns:['Label','Subtitle','Sheet','Row','Column'], rows:input.map(([title,sub],i)=>[title,sub||'',1+Math.floor(i/count),1+Math.floor(i%count/columns),1+i%columns]),
    artifact:{extension:'html',body,type:'text/html;charset=utf-8'}};
}

export const app = { ...{
  "slug": "label-layout",
  "title": "Label Layout",
  "theme": "plum",
  "action": "Lay out labels",
  "description": "Lay out a list of labels on A4 or Letter paper and download a printable sheet.",
  "fields": [
    {
      "id": "labels",
      "label": "Label lines",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One heading and optional subtitle per line."
    },
    {
      "id": "paper",
      "label": "Paper size",
      "initial": "a4",
      "options": [
        [
          "a4",
          "A4"
        ],
        [
          "letter",
          "Letter"
        ]
      ]
    },
    {
      "id": "width",
      "label": "Label width in mm",
      "kind": "number",
      "initial": "64"
    },
    {
      "id": "height",
      "label": "Label height in mm",
      "kind": "number",
      "initial": "30"
    },
    {
      "id": "margin",
      "label": "Page margin in mm",
      "kind": "number",
      "initial": "8"
    },
    {
      "id": "gap",
      "label": "Gap in mm",
      "kind": "number",
      "initial": "2"
    }
  ],
  "sample": {
    "labels": "First aid,Station A\nWelcome desk,North entrance\nTools,Room 4",
    "paper": "a4",
    "width": "64",
    "height": "30",
    "margin": "8",
    "gap": "2"
  }
}, solve };
