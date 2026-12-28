export function solve(input) {
  const {sampleWidth,sampleHeight,stitches,rows,width,height,repeat,edges}=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,Number(value)]));
  if ([sampleWidth,sampleHeight,width,height].some(value=>!Number.isFinite(value)||value<=0||value>10000)||
      [stitches,rows,repeat].some(value=>!Number.isInteger(value)||value<1||value>10000) || !Number.isInteger(edges)||edges<0||edges>10000) {
    throw new Error('Provide positive measurements, whole stitch and row counts, and a nonnegative edge count.');
  }
  // Compare whole repeats before rounding. Decimal inputs can place an
  // exact half just below the midpoint when the swatch rate is rounded first.
  function decimal(value) {
    const [digits, power] = value.toString().split('e');
    const places = (digits.split('.')[1] || '').length - Number(power || 0);
    return [BigInt(digits.replace('.', '')) * 10n ** BigInt(Math.max(0,-places)),
      10n ** BigInt(Math.max(0,places))];
  }
  function fit(target, swatch, count, unit, fixed) {
    const [t,td]=decimal(target), [s,sd]=decimal(swatch);
    const rest = t*sd*BigInt(count) - BigInt(fixed)*s*td;
    const step = s*td*BigInt(unit);
    const units = rest <= 0n ? 1 : Math.max(1, Number((2n*rest + step)/(2n*step)));
    return fixed + units*unit;
  }
  const matched=fit(width,sampleWidth,stitches,repeat,edges);
  const rowCount=fit(height,sampleHeight,rows,1,0);
  if (![matched,rowCount].every(Number.isSafeInteger)) throw new Error('Use a swatch and target with practical dimensions.');
  return {summary:matched+' stitches · '+rowCount+' rows',note:'Halfway counts round up. The stitch total includes edge stitches. Differences use your input unit.',
    columns:['Dimension','Target','Count','Estimated size','Difference'], rows:[
      ['Width',width,matched,...estimate(matched*sampleWidth/stitches,width)],
      ['Height',height,rowCount,...estimate(rowCount*sampleHeight/rows,height)]
    ]};
  function estimate(actual,target) {
    return [Number(actual.toPrecision(8)), Number((actual-target).toFixed(6))];
  }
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
