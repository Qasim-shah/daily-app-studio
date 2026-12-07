export function solve(input) {
  const {length,width,between,lane,border}=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,Number(value)]));
  if ([length,width,between,lane].some(value=>!Number.isFinite(value)||value<=0||value>20000)||!Number.isFinite(border)||border<0) throw new Error('Enter positive dimensions and spacing, and a nonnegative margin.');
  const x=length-2*border,y=width-2*border;
  if (x<0||y<0) throw new Error('The margin leaves no usable area.');
  const plants=Math.floor(x/between+1e-10)+1,rows=Math.floor(y/lane+1e-10)+1;
  if (!Number.isInteger(plants)||!Number.isInteger(rows)||plants*rows>1000) throw new Error('Use up to 1,000 positions.');
  const startX=(length-(plants-1)*between)/2,startY=(width-(rows-1)*lane)/2;
  const short=value=>Number(value.toFixed(2));
  const grid=[];
  for (let row=0;row<rows;row++) for (let col=0;col<plants;col++) grid.push([row+1,col+1,short(startX+col*between),short(startY+row*lane)]);
  const diagram=rows<=24&&plants<=32?Array.from({length:rows},()=>Array.from({length:plants},()=> '●').join('  ')).join('\n'):'';
  return {summary:grid.length+' positions · '+rows+' rows × '+plants+' plants',
    note:'Positions are centered in the bed. Coordinates are measured from one corner.',
    columns:['Row','Position','Along length (cm)','Along width (cm)'],rows:grid,preview:diagram};
}

export const app = { ...{
  "slug": "bed-grid",
  "title": "Bed Grid",
  "theme": "green",
  "action": "Lay out planting positions",
  "description": "Sketch a rectangular garden bed using the row spacing, plant spacing, and margins you choose.",
  "fields": [
    {
      "id": "length",
      "label": "Bed length in cm",
      "kind": "number"
    },
    {
      "id": "width",
      "label": "Bed width in cm",
      "kind": "number"
    },
    {
      "id": "between",
      "label": "Plant spacing in cm",
      "kind": "number"
    },
    {
      "id": "lane",
      "label": "Row spacing in cm",
      "kind": "number"
    },
    {
      "id": "border",
      "label": "Margin per side in cm",
      "kind": "number",
      "initial": "0"
    }
  ],
  "sample": {
    "length": "120",
    "width": "80",
    "between": "30",
    "lane": "25",
    "border": "10"
  }
}, solve };
