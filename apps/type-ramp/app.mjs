export function solve(input) {
  const {smallWidth,largeWidth,smallSize,largeSize,factor,count}=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,Number(value)]));
  if ([smallWidth,largeWidth].some(n=>!Number.isInteger(n)||n<200||n>8000)||largeWidth<=smallWidth||
      [smallSize,largeSize].some(n=>!Number.isFinite(n)||n<8||n>200)||largeSize<smallSize||
      !Number.isFinite(factor)||factor<1||factor>1.5||!Number.isInteger(count)||count<1||count>8) throw new Error('Use ordered viewport widths and type sizes, a ratio from 1 to 1.5, and 1 to 8 steps.');
  const display=n=>String(Number(n.toFixed(5)));
  const rows=Array.from({length:count},(_,index)=>{
    const lo=smallSize*factor**index,hi=largeSize*factor**index;
    const slope=(hi-lo)/(largeWidth-smallWidth);
    const intercept=(lo-slope*smallWidth)/16;
    const fluid=display(intercept)+'rem + '+display(slope*100)+'vw';
    return ['--type-'+index,display(lo),display(hi),'clamp('+display(lo/16)+'rem, '+fluid+', '+display(hi/16)+'rem)'];
  });
  const body=':root {\n'+rows.map(([token,,,css])=>'  '+token+': '+css+';').join('\n')+'\n}\n';
  return {summary:rows.length+' fluid type tokens',note:'The exporter uses a 16 px reference root size to express type in rem.',
    typeRamp:rows.map(([token,,,css])=>[token,css]),columns:['Token','Small size','Large size','Rule'],rows,
    artifact:{extension:'css',body,type:'text/css;charset=utf-8'}};
}

export const app = { ...{
  "slug": "type-ramp",
  "title": "Type Ramp",
  "theme": "plum",
  "action": "Build type scale",
  "description": "Create a fluid type scale with CSS clamp values and preview it in your browser.",
  "fields": [
    {
      "id": "smallWidth",
      "label": "Small viewport width in px",
      "kind": "number",
      "initial": "320"
    },
    {
      "id": "largeWidth",
      "label": "Large viewport width in px",
      "kind": "number",
      "initial": "1280"
    },
    {
      "id": "smallSize",
      "label": "Small base size in px",
      "kind": "number",
      "initial": "16"
    },
    {
      "id": "largeSize",
      "label": "Large base size in px",
      "kind": "number",
      "initial": "20"
    },
    {
      "id": "factor",
      "label": "Scale ratio",
      "kind": "number",
      "initial": "1.2"
    },
    {
      "id": "count",
      "label": "Scale steps",
      "kind": "number",
      "initial": "4"
    }
  ],
  "sample": {
    "smallWidth": "320",
    "largeWidth": "1280",
    "smallSize": "16",
    "largeSize": "20",
    "factor": "1.2",
    "count": "4"
  }
}, solve };
