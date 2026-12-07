import {csvRows} from './common.mjs';
function quantity(text) {
  const value=text?.trim()||'';
  const match=value.match(/^([+-]?)(\d{1,14})(?:\.(\d{1,6}))?$/);
  if (!match) throw new Error('Use plain decimals with up to six fractional places.');
  const scaled=BigInt(match[2])*1_000_000n+BigInt((match[3]||'').padEnd(6,'0'));
  return match[1]==='-'?-scaled:scaled;
}
export function solve({input}) {
  const rows=csvRows(input).map(([raw,l,m,h,...extra])=>{
    const name=raw.trim(),low=quantity(l),measure=quantity(m),high=quantity(h);
    if (!name||extra.length||low>high) throw new Error('Each item needs lower and upper limits in order.');
    return [name,l.trim(),m.trim(),h.trim(),measure<low?'Below range':measure>high?'Above range':'In range'];
  });
  return {summary:rows.length+' measurements · '+rows.filter(row=>row[4]!=='In range').length+' outside tolerance',
    note:'Limits are inclusive. Use the same unit for all three values in a row.',
    columns:['Item','Lower','Measured','Upper','Result'],rows};
}

export const app = { ...{
  "slug": "tolerance-table",
  "title": "Tolerance Table",
  "theme": "blue",
  "action": "Check measurements",
  "description": "Compare inspection measurements with user-supplied lower and upper tolerance limits.",
  "fields": [
    {
      "id": "input",
      "label": "Measurement lines",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One item, lower limit, measured value, and upper limit per line."
    }
  ],
  "sample": {
    "input": "Panel A,9.95,10,10.05\nPanel B,9.95,9.94,10.05\nPanel C,11.2,11.21,11.21"
  }
}, solve };
