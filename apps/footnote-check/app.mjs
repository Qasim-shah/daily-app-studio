export function solve({input}) {
  if (!input.trim()) throw new Error('Enter Markdown containing footnotes.');
  const records=new Map();
  const find=key=>{
    if (!records.has(key)) records.set(key,{uses:[],definitions:[]});
    return records.get(key);
  };
  let fence=null;
  for (const [index,line] of input.replace(/\r\n?/g,'\n').split('\n').entries()) {
    const marker=line.match(/^\s*(\x60{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence=marker[1];
      else if (marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!marker[2].trim()) fence=null;
      continue;
    }
    if (fence) continue;
    const definition=line.match(/^ {0,3}\[\^([A-Za-z0-9._-]+)\]:/);
    if (definition) find(definition[1]).definitions.push(index+1);
    const visible=(definition?line.slice(definition[0].length):line).replace(/(\x60+)[^\x60]*\1/g,'').replace(/\\[\\[\]]/g,'');
    for (const match of visible.matchAll(/\[\^([A-Za-z0-9._-]+)\]/g)) find(match[1]).uses.push(index+1);
  }
  const rows=[];
  for (const [id,{uses,definitions}] of records) {
    const review=[];
    if (!definitions.length) review.push('Missing definition');
    if (definitions.length>1) review.push('Repeated definition');
    if (!uses.length) review.push('Unused definition');
    rows.push([id,uses.join(', '),definitions.join(', '),review.join(' · ')||'—']);
  }
  return {summary:rows.length+' footnotes checked · '+rows.filter(row=>row[3]!=='—').length+' findings',
    note:'Supports simple letter, digit, dot, underscore and hyphen footnote identifiers.',columns:['ID','Reference lines','Definition lines','Finding'],rows};
}

export const app = { ...{
  "slug": "footnote-check",
  "title": "Footnote Check",
  "theme": "berry",
  "action": "Audit footnotes",
  "description": "Find missing, repeated, and unused Markdown footnote definitions before handing off a draft.",
  "fields": [
    {
      "id": "input",
      "label": "Markdown text",
      "kind": "area",
      "file": ".md,.txt"
    }
  ],
  "sample": {
    "input": "A first note[^a] and a missing one[^b].\n\n[^a]: One.\n[^a]: Two.\n[^c]: Never cited."
  }
}, solve };
