import {csvRows} from './common.mjs';
const namePattern=/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const literal=/^(?:#(?:[a-f\d]{3}|[a-f\d]{4}|[a-f\d]{6}|[a-f\d]{8})|-?(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em|ch|vw|vh|%|ms|s)?)$/i;
export function solve({input}) {
  const data=csvRows(input);
  if (data.length>500) throw new Error('Use up to 500 tokens.');
  const map=new Map();
  for (const [raw,source,...extra] of data) {
    const name=raw.trim(), value=source?.trim()||'';
    if (!namePattern.test(name)||map.has(name)||extra.length||(!literal.test(value)&&!namePattern.test(value.startsWith('@')?value.slice(1):''))) throw new Error('Use a unique kebab-case name and safe token value. Check '+(name||'the blank token')+'.');
    map.set(name,value);
  }
  const done=new Set(),visiting=new Set();
  function resolve(name) {
    if (done.has(name)) return;
    if (!map.has(name)) throw new Error('Unknown token alias: '+name+'.');
    if (visiting.has(name)) throw new Error('Alias cycle at '+name+'.');
    const value=map.get(name);
    visiting.add(name);
    if (value.startsWith('@')) resolve(value.slice(1));
    visiting.delete(name);done.add(name);
  }
  for (const name of map.keys()) resolve(name);
  const mapped=[...map].map(([name,value])=>['--'+name,value.startsWith('@')?'var(--'+value.slice(1)+')':value]);
  const count=[...map.values()].filter(v=>v.startsWith('@')).length;
  const body=':root {\n'+mapped.map(([name,value])=>'  '+name+': '+value+';').join('\n')+'\n}\n';
  return {summary:map.size+' CSS tokens · '+count+(count===1?' alias':' aliases'),
    columns:['Property','CSS value'],rows:mapped,preview:body,artifact:{extension:'css',body,type:'text/css;charset=utf-8'}};
}

export const app = { ...{
  "slug": "token-export",
  "title": "Token Export",
  "theme": "plum",
  "action": "Export CSS tokens",
  "description": "Convert a token list into CSS custom properties, with alias validation and a preview.",
  "fields": [
    {
      "id": "input",
      "label": "Token lines",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One token name and a hex color, number, length or @alias per line."
    }
  ],
  "sample": {
    "input": "ink,#173431\naccent,@ink\nspacing-md,1rem"
  }
}, solve };
