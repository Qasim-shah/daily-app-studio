import {csvRows} from './common.mjs';
function area(w,h) {
  const values=[w,h].map(Number);
  if (values.some(value=>!Number.isFinite(value)||value<=0||value>1000)) throw new Error('Enter positive measured widths and heights in meters.');
  return values[0]*values[1];
}
export function solve({walls,openings,coverage,coats}) {
  const rate=Number(coverage),layers=Number(coats);
  if (!Number.isFinite(rate)||rate<=0||rate>1000||!Number.isInteger(layers)||layers<1||layers>20) throw new Error('Enter positive coverage and 1 to 20 coats.');
  const found=new Map();
  for (const [raw,w,h,...extra] of csvRows(walls)) {
    const name=raw.trim();
    if (!name||found.has(name)||extra.length) throw new Error('Enter each wall once with a width and height.');
    found.set(name,{wall:area(w,h),deduct:0});
  }
  if (openings.trim()) for (const [raw,w,h,...other] of csvRows(openings)) {
    const wall=found.get(raw.trim());
    if (!wall||other.length) throw new Error('Every opening needs a known wall, width and height.');
    wall.deduct+=area(w,h);
  }
  const pretty=n=>Number(n.toFixed(2));
  let total=0;
  const rows=[...found].map(([name,{wall,deduct}])=>{
    if (deduct>wall+1e-8) throw new Error('Openings exceed the wall area for '+name+'.');
    const net=Math.max(0,wall-deduct);
    total+=net;
    return [name,pretty(wall),pretty(deduct),pretty(net)];
  });
  return {summary:pretty(total)+' m² to paint · '+pretty(total*layers/rate)+' L',
    note:'The estimate multiplies net wall area by the coat count and divides by the coverage you entered.',
    columns:['Wall','Total m²','Opening m²','Paintable m²'],rows};
}

export const app = { ...{
  "slug": "paint-surface",
  "title": "Paint Surface",
  "theme": "earth",
  "action": "Estimate paint volume",
  "description": "Estimate paint from wall dimensions, openings, coat count, and the coverage on your product label.",
  "fields": [
    {
      "id": "walls",
      "label": "Wall measurements",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One wall name, width in meters, and height in meters per line."
    },
    {
      "id": "openings",
      "label": "Openings",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Optional. One wall name, opening width, and opening height per line."
    },
    {
      "id": "coverage",
      "label": "Coverage in square meters per liter",
      "kind": "number",
      "initial": "10"
    },
    {
      "id": "coats",
      "label": "Coats",
      "kind": "number",
      "initial": "2"
    }
  ],
  "sample": {
    "walls": "North,4,2.5\nEast,3,2.5",
    "openings": "North,1,2",
    "coverage": "10",
    "coats": "2"
  },
  "layout": "wide"
}, solve };
