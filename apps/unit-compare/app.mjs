import {csvRows} from './common.mjs';
const source=new Map([['g',['mass',1n]],['kg',['mass',1000n]],['ml',['volume',1n]],['l',['volume',1000n]],['each',['count',1n]]]);
const bases=new Map([['100g',['mass',100n,'100 g']],['kg',['mass',1000n,'kg']],['L',['volume',1000n,'L']],['each',['count',1n,'item']]]);
function scaled(raw) {
  const match=raw?.trim().match(/^(\d{1,9})(?:\.(\d{1,4}))?$/);
  if (!match) throw new Error('Use plain amounts with up to four decimal places.');
  return BigInt(match[1])*10000n+BigInt((match[2]||'').padEnd(4,'0'));
}
export function solve({input,basis,currency}) {
  if (!bases.has(basis)||!['USD','CAD','EUR','GBP'].includes(currency)) throw new Error('Choose one basis and price currency.');
  const [group,factor,label]=bases.get(basis);
  const format=new Intl.NumberFormat('en-US',{style:'currency',currency,maximumFractionDigits:2});
  const packages=csvRows(input).map(([raw,price,quantity,unit,...extra])=>{
    const name=raw.trim(),u=unit?.trim().toLowerCase(),value=scaled(price),size=scaled(quantity);
    if (!name||extra.length||!source.has(u)||source.get(u)[0]!==group||size<=0n) throw new Error('Give each product a positive quantity in the selected measurement category.');
    const mass=size*source.get(u)[1];
    return {name,value,mass,amount:quantity.trim()+' '+unit.trim()};
  }).sort((a,b)=>{
    const x=a.value*b.mass,y=b.value*a.mass;return x<y?-1:x>y?1:0;
  });
  const rows=packages.map(({name,value,mass,amount})=>[name,format.format(Number(value)/10000),amount,format.format(Number(value*factor)/Number(mass))+' / '+label]);
  return {summary:rows.length+' packages compared',note:'Ranked by exact relative price within one measurement category.',
    columns:['Package','Price','Amount','Unit price'],rows};
}

export const app = { ...{
  "slug": "unit-compare",
  "title": "Unit Compare",
  "theme": "earth",
  "action": "Compare unit prices",
  "description": "Compare package prices on the same weight, volume, or item-count basis.",
  "fields": [
    {
      "id": "input",
      "label": "Package list",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One product, price, amount, and unit per line. Use g, kg, mL, L, or each."
    },
    {
      "id": "basis",
      "label": "Comparison basis",
      "initial": "100g",
      "options": [
        [
          "100g",
          "Per 100 g"
        ],
        [
          "kg",
          "Per kg"
        ],
        [
          "L",
          "Per liter"
        ],
        [
          "each",
          "Per item"
        ]
      ]
    },
    {
      "id": "currency",
      "label": "Price currency",
      "initial": "USD",
      "options": [
        [
          "USD",
          "USD"
        ],
        [
          "CAD",
          "CAD"
        ],
        [
          "EUR",
          "EUR"
        ],
        [
          "GBP",
          "GBP"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Small,4.25,500,g\nLarge,7.50,1,kg",
    "basis": "100g",
    "currency": "USD"
  }
}, solve };
