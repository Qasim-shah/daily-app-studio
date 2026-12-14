import { bitmapBlob,columnIndex,table } from './common.mjs';

export function analyze(points,baseCount,minimum) {
  const sorted = points.slice(0,baseCount).map(point=>point.value).sort((a,b)=>a-b);
  const middle = Math.floor(sorted.length/2);
  const median = sorted.length % 2 ? sorted[middle] : sorted[middle-1] / 2 + sorted[middle] / 2;
  const runs = [];
  let start = baseCount, lastSide = 0;
  for (let i = baseCount; i <= points.length; i++) {
    const side = i === points.length ? 0 : Math.sign(points[i].value-median);
    if (side === lastSide) continue;
    if (lastSide && i-start >= minimum) runs.push({start,end:i-1,side:lastSide});
    start = i;
    lastSide = side;
  }
  return { median,runs };
}

export async function solve({ source, baseline, length }) {
  const data = table(source,'The measurement CSV');
  const sampleColumn = columnIndex(data.columns,'Sample');
  const valueColumn = columnIndex(data.columns,'Value');
  const baseCount = Number(baseline), minimum = Number(length);
  if (!Number.isInteger(baseCount) || baseCount < 3 || baseCount >= data.rows.length ||
      !Number.isInteger(minimum) || minimum < 2 || minimum > 25 || data.rows.length > 500) {
    throw new Error('Use a baseline of at least 3 samples, a run length of 2 to 25, and up to 500 total measurements.');
  }
  const points = data.rows.map((row,index) => {
    const sample = row[sampleColumn].trim(), raw = row[valueColumn].trim();
    const value = Number(raw);
    if (!sample || !raw || !Number.isFinite(value) || Math.abs(value) > 1e12) {
      throw new Error('Use a sample label and a measurement between −10¹² and 10¹² on record ' + (index+2) + '.');
    }
    return {sample,value};
  });
  const {median,runs} = analyze(points,baseCount,minimum);
  const low = Math.min(...points.map(point=>point.value));
  const high = Math.max(...points.map(point=>point.value));
  const range = high-low || 1;
  const x = i => 72 + 660*i / (points.length-1);
  const y = value => high === low ? 170 : 313 - 268*(value-low)/range;
  const canvas = document.createElement('canvas');
  canvas.width = 760;
  canvas.height = 365;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,760,365);
  ctx.fillStyle = '#eaf0f6';
  ctx.fillRect(72,37,x(baseCount-.5)-72,284);
  ctx.fillStyle = '#792b50';
  ctx.globalAlpha = .13;
  for (const {start,end} of runs) ctx.fillRect(x(start)-4,37,x(end)-x(start)+8,284);
  ctx.globalAlpha = 1;
  ctx.font = '13px system-ui';
  ctx.fillStyle = '#1a3248';
  ctx.fillText('Baseline measurements',76,27);
  ctx.fillText('Sample order →',620,345);
  ctx.textAlign = 'right';
  ctx.font = '12px system-ui';
  ctx.fillText(high.toPrecision(4),66,y(high)+4);
  if (high !== low) ctx.fillText(low.toPrecision(4),66,y(low)+4);
  ctx.setLineDash([5,4]);
  ctx.strokeStyle = '#79556f';
  ctx.beginPath();
  ctx.moveTo(72,y(median));
  ctx.lineTo(732,y(median));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#2c668d';
  ctx.fillStyle = '#2c668d';
  ctx.beginPath();
  for (const [index,point] of points.entries()) {
    if (!index) ctx.moveTo(x(index),y(point.value));
    else ctx.lineTo(x(index),y(point.value));
  }
  ctx.stroke();
  if (points.length <= 90) for (const [index,point] of points.entries()) {
    ctx.beginPath();
    ctx.arc(x(index),y(point.value),2.75,0,Math.PI*2);
    ctx.fill();
  }
  const blob = await bitmapBlob(canvas);
  return {
    summary: points.length + ' samples · ' + runs.length + (runs.length === 1 ? ' run to review' : ' runs to review'),
    note:'Baseline median ' + Number(median.toPrecision(8)) + '. A value on the median ends the run.',
    columns:['Start sample','End sample','Points','Side of baseline'],
    rows:runs.map(({start,end,side})=>[points[start].sample,points[end].sample,end-start+1,side>0?'Above':'Below']),
    image:{blob,alt:'Measurements in order with baseline median and highlighted runs'},
    artifact:{extension:'png',body:blob,type:blob.type}
  };
}

export const app = {
  slug:'run-chart',title:'Run Chart',theme:'blue',layout:'wide',action:'Plot measurement runs',
  description:'Plot ordered measurements and highlight long stretches above or below a baseline median.',
  fields:[
    {id:'source',label:'Measurements CSV',kind:'area',rows:7,file:'.csv',help:'Use Sample and Value columns. Keep observations in measurement order.'},
    {id:'baseline',label:'First samples in baseline',kind:'number',initial:'6'},
    {id:'length',label:'Minimum points in a run',kind:'number',initial:'4'}
  ],
  sample:{baseline:'6',length:'4',source:'Sample,Value\nS1,10\nS2,9\nS3,11\nS4,10\nS5,10\nS6,9\nS7,14\nS8,15\nS9,14\nS10,16\nS11,15\nS12,9'},solve
};
