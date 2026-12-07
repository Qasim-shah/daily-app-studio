export function solve(input) {
  const {sampleWidth,sampleHeight,stitches,rows,width,height,repeat,edges}=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,Number(value)]));
  if ([sampleWidth,sampleHeight,width,height].some(value=>!Number.isFinite(value)||value<=0||value>10000)||
      [stitches,rows,repeat].some(value=>!Number.isInteger(value)||value<1||value>10000) || !Number.isInteger(edges)||edges<0||edges>10000) {
    throw new Error('Provide positive measurements, whole stitch and row counts, and a nonnegative edge count.');
  }
  const perWidth=stitches/sampleWidth,perHeight=rows/sampleHeight;
  const matched=edges+Math.max(1,Math.round((width*perWidth-edges)/repeat))*repeat;
  const rowCount=Math.max(1,Math.round(height*perHeight));
  if (![matched,rowCount].every(Number.isSafeInteger)) throw new Error('Use a swatch and target with practical dimensions.');
  return {summary:matched+' stitches · '+rowCount+' rows',note:'Use the same unit throughout. The stitch total includes your edge stitches.',
    columns:['Dimension','Target','Count','Estimated size'],rows:[['Width',width,matched,Number((matched/perWidth).toFixed(2))],['Height',height,rowCount,Number((rowCount/perHeight).toFixed(2))]]};
}

export const app = { ...{
  "slug": "gauge-fit",
  "title": "Gauge Fit",
  "theme": "earth",
  "action": "Calculate stitch counts",
  "description": "Convert a measured swatch into stitch and row counts, accounting for pattern repeats.",
  "fields": [
    {
      "id": "sampleWidth",
      "label": "Swatch width",
      "kind": "number"
    },
    {
      "id": "sampleHeight",
      "label": "Swatch height",
      "kind": "number"
    },
    {
      "id": "stitches",
      "label": "Stitches in swatch",
      "kind": "number"
    },
    {
      "id": "rows",
      "label": "Rows in swatch",
      "kind": "number"
    },
    {
      "id": "width",
      "label": "Target width",
      "kind": "number"
    },
    {
      "id": "height",
      "label": "Target height",
      "kind": "number"
    },
    {
      "id": "repeat",
      "label": "Stitch repeat",
      "kind": "number",
      "initial": "1"
    },
    {
      "id": "edges",
      "label": "Extra edge stitches",
      "kind": "number",
      "initial": "0"
    }
  ],
  "sample": {
    "sampleWidth": "10",
    "sampleHeight": "10",
    "stitches": "21",
    "rows": "28",
    "width": "37",
    "height": "30",
    "repeat": "6",
    "edges": "2"
  }
}, solve };
