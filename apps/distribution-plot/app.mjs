import {bitmapBlob} from './common.mjs';
export async function solve({input,bins}) {
  const values=input.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(value=>/^[+-]?\d{1,12}(?:\.\d{1,8})?$/.test(value)?Number(value):NaN);
  const count=Number(bins);
  if (values.length<2||values.length>5000||values.some(value=>!Number.isFinite(value))||!Number.isInteger(count)||count<1||count>40) throw new Error('Use 2 to 5,000 numbers and 1 to 40 bins.');
  const min=Math.min(...values),max=Math.max(...values);
  if (max===min) throw new Error('Enter a series with at least two different values.');
  const width=(max-min)/count, frequency=Array(count).fill(0);
  for (const value of values) frequency[Math.min(count-1,Math.max(0,Math.floor((value-min)/width))) ]++;
  const format=value=>String(Number(value.toPrecision(12)));
  const canvas=document.createElement('canvas');
  canvas.width=760;canvas.height=390;
  const context=canvas.getContext('2d');
  const left=64,right=22,top=64,bottom=54;
  const totalW=canvas.width-left-right,totalH=canvas.height-top-bottom,baseline=top+totalH;
  const maxHits=Math.max(...frequency);
  context.fillStyle='#f9fbf7';context.fillRect(0,0,canvas.width,canvas.height);
  context.fillStyle='#1b2d39';context.font='600 24px system-ui';context.fillText('Frequency by value range',left,33);
  context.font='15px system-ui, sans-serif';
  const step=Math.max(1,Math.ceil(maxHits/5));
  for (let tick=0;tick<=maxHits;tick+=step) {
    const y=baseline-tick/maxHits*totalH;
    context.fillStyle='#becbcf';context.fillRect(left,y,totalW,1);
    context.fillStyle='#1b2d39';context.fillText(String(tick),14,y+4,42);
  }
  frequency.forEach((value,i)=>{
    const barHeight=totalH*value/maxHits;
    context.fillStyle='#297468';
    context.fillRect(left+i*totalW/count+1,baseline-barHeight,totalW/count-2,barHeight);
  });
  context.fillStyle='#1b2d39';context.fillText('Values',left,canvas.height-10);
  context.fillText(format(min),left,baseline+19,100);
  context.textAlign='right';context.fillText(format(max),canvas.width-right,baseline+19,100);
  const rows=frequency.map((hits,i)=>[format(min+i*width)+'–'+format(i===count-1?max:min+(i+1)*width),hits]);
  const blob=await bitmapBlob(canvas);
  return {summary:values.length+' values · '+count+' bins',note:'The last bin includes the maximum value.',
    columns:['Interval','Frequency'],rows,image:{blob,alt:'Histogram of the supplied values'},artifact:{extension:'png',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "distribution-plot",
  "title": "Distribution Plot",
  "theme": "blue",
  "action": "Plot distribution",
  "description": "See the distribution of a numeric series using your chosen number of bins, then save the chart.",
  "fields": [
    {
      "id": "input",
      "label": "Numeric values",
      "kind": "area",
      "file": ".txt",
      "help": "One plain decimal per line."
    },
    {
      "id": "bins",
      "label": "Number of bins",
      "kind": "number",
      "initial": "8"
    }
  ],
  "sample": {
    "input": "1\n1.5\n2\n3\n3.5\n4\n4.2\n5\n6\n7",
    "bins": "4"
  }
}, solve };
