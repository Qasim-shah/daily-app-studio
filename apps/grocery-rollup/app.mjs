import {csvRows} from './common.mjs';
const metric=new Map([['g',['g',1]],['kg',['g',1000]],['mg',['g',.001]],['l',['mL',1000]],['ml',['mL',1]],['cl',['mL',10]]]);
function amount(raw) {
  const input=raw?.trim()||'';
  if (/^\d{1,8}(?:\.\d{1,4})?$/.test(input)) return Number(input);
  const parts=input.match(/^(?:(\d{1,5})\s+)?(\d{1,5})\/(\d{1,5})$/);
  if (!parts||Number(parts[3])===0) return NaN;
  return Number(parts[1]||0)+Number(parts[2])/Number(parts[3]);
}
export function solve({input}) {
  const source=csvRows(input);
  const combined=new Map();
  for (const [i,[name,value,unit='',...extra]] of source.entries()) {
    const label=name.trim().replace(/\s+/g,' ');
    const quantity=amount(value);
    if (!label||!Number.isFinite(quantity)||quantity<=0||extra.length) throw new Error('Check ingredient and quantity on line '+(i+1)+'.');
    const token=unit.trim().toLowerCase();
    const [base,scale]=metric.get(token)||[token||'items',1];
    const id=JSON.stringify([label.toLowerCase(),base]);
    if (!combined.has(id)) combined.set(id,{label,base,total:0});
    combined.get(id).total+=quantity*scale;
  }
  const rows=[...combined.values()].map(({label,base,total})=>[label,Number(total.toFixed(5)),base]);
  return {summary:source.length+' entries · '+rows.length+' shopping lines',
    note:'Metric mass and volume units are combined separately. Other units stay grouped by their label.',
    columns:['Ingredient','Amount','Unit'],rows};
}

export const app = { ...{
  "slug": "grocery-rollup",
  "title": "Grocery Rollup",
  "theme": "earth",
  "action": "Combine shopping amounts",
  "description": "Combine ingredients from multiple recipes into one list using exact-name grouping and compatible metric units.",
  "fields": [
    {
      "id": "input",
      "label": "Ingredient lines",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One ingredient, amount, and unit per line. Units can be blank for whole items."
    }
  ],
  "sample": {
    "input": "Flour,1,kg\nflour,350,g\nMilk,0.5,L\nMilk,250,mL\nEggs,2,\nEggs,3,"
  }
}, solve };
