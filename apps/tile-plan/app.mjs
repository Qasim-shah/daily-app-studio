export function solve({width,height,paper,margin,overlap}) {
  const sizes={a4:[210,297],landscape:[297,210],letter:[215.9,279.4]};
  const dimensions=sizes[paper];
  const [w,h,m,o]=[width,height,margin,overlap].map(Number);
  if (!dimensions||[w,h,m,o].some(n=>!Number.isFinite(n))||w<=0||h<=0||w>20000||h>20000||m<0||o<0) throw new Error('Use positive poster dimensions and nonnegative margin and overlap.');
  const [a,b]=dimensions.map(side=>side-2*m);
  if (o>=Math.min(a,b)) throw new Error('Margin and overlap leave no printable step between tiles.');
  const dx=a-o,dy=b-o;
  const cols=Math.max(1,Math.ceil((w-o)/dx-1e-10));
  const rows=Math.max(1,Math.ceil((h-o)/dy-1e-10));
  if (cols*rows>500) throw new Error('Use a plan requiring no more than 500 tiles.');
  const render=x=>String(Number(x.toPrecision(13)));
  const span=(start,end)=>{
    const a=render(start),b=render(end);
    if (!(Number(b)>Number(a))) throw new Error('This crop is too narrow to represent. Adjust the margins or poster size.');
    return a+'–'+b;
  };
  const positions=[];
  for (let row=0;row<rows;row++) for (let col=0;col<cols;col++) {
    const x=col*dx,y=row*dy;
    positions.push([1+positions.length,row+1,col+1,span(x,Math.min(w,x+a)),span(y,Math.min(h,y+b))]);
  }
  const size = n => String(Number(n.toPrecision(8)));
  const count = (n, name) => n+' '+name+(n===1?'':'s');
  return {summary:count(positions.length,'tile')+' · '+count(cols,'column')+' × '+count(rows,'row'),
    note:'Measure from the top left in millimeters. The bottom-right tile covers ' +
      size(Math.min(a,w-(cols-1)*dx)) + ' × ' + size(Math.min(b,h-(rows-1)*dy)) + ' mm.',
    columns:['Tile','Row','Column','Horizontal crop','Vertical crop'],rows:positions};
}

export const app = { ...{
  "slug": "tile-plan",
  "title": "Tile Plan",
  "theme": "earth",
  "action": "Plan poster tiles",
  "description": "Calculate numbered page windows for printing a large poster with overlaps.",
  "fields": [
    {
      "id": "width",
      "label": "Poster width in mm",
      "kind": "number"
    },
    {
      "id": "height",
      "label": "Poster height in mm",
      "kind": "number"
    },
    {
      "id": "paper",
      "label": "Paper",
      "initial": "a4",
      "options": [
        [
          "a4",
          "A4 portrait"
        ],
        [
          "landscape",
          "A4 landscape"
        ],
        [
          "letter",
          "Letter portrait"
        ]
      ]
    },
    {
      "id": "margin",
      "label": "Margin per side in mm",
      "kind": "number",
      "initial": "10"
    },
    {
      "id": "overlap",
      "label": "Overlap in mm",
      "kind": "number",
      "initial": "5"
    }
  ],
  "sample": {
    "width": "350",
    "height": "400",
    "paper": "a4",
    "margin": "10",
    "overlap": "10"
  }
}, solve };
