function records(input) {
  const result=[];
  const pattern=/@([a-z]+)\s*([({])\s*([^,\s)}]+)\s*,/gi;
  let match;
  while ((match=pattern.exec(input))) {
    const close=match[2]==='{'?'}':')';
    let depth=1,brace=0,quoted=false,i=pattern.lastIndex;
    const begin=i;
    for (;i<input.length;i++) {
      const ch=input[i];
      if (ch==='\\') {i++;continue;}
      if (ch==='"'&&(match[2]==='{'?depth===1:brace===0)) {quoted=!quoted;continue;}
      if (quoted) continue;
      if (match[2]==='(') {
        if (ch==='{') {brace++;continue;}
        if (ch==='}'&&brace) {brace--;continue;}
        if (brace) continue;
      }
      if (ch===match[2]) depth++;
      else if (ch===close&&--depth===0) break;
    }
    if (i===input.length) throw new Error('Unclosed BibTeX entry for '+match[3]+'.');
    pattern.lastIndex=i+1;
    if (!/^(string|comment|preamble)$/i.test(match[1])) result.push({key:match[3],body:input.slice(begin,i)});
  }
  return result;
}
export function solve({input}) {
  const found=records(input);
  if (!found.length||found.length>2000) throw new Error('Use a BibTeX export with 1 to 2,000 entries.');
  const keys=new Set(),dois=new Set();
  const rows=found.map(({key,body})=>{
    const notes=[];
    if (keys.has(key)) notes.push('Repeated key');
    keys.add(key);
    const match=body.match(/(?:^|,\s*)doi\s*=\s*(?:\{([^{}]*)\}|"([^"]*)"|([^\s,]+))/im);
    const doi=(match?.[1]||match?.[2]||match?.[3]||'').trim().replace(/^https?:\/\/(?:dx\.)?doi\.org\/|^doi:\s*/i,'').toLowerCase();
    if (doi&&dois.has(doi)) notes.push('Repeated DOI');
    if (doi) dois.add(doi);
    return [key,doi,notes.join(' · ')||'—'];
  });
  const warnings=rows.filter(row=>row[2]!=='—').length;
  return {summary:rows.length+' references · '+warnings+(warnings===1?' needs review':' need review'),
    note:'DOI matching uses explicit DOI fields. Citation keys match exactly.',
    columns:['Citation key','DOI','Review'],rows};
}

export const app = { ...{
  "slug": "reference-index",
  "title": "Reference Index",
  "theme": "plum",
  "action": "Review bibliography",
  "description": "Find repeated citation keys and DOI references in a BibTeX export.",
  "fields": [
    {
      "id": "input",
      "label": "BibTeX entries",
      "kind": "area",
      "file": ".bib,.txt"
    }
  ],
  "sample": {
    "input": "@article{alpha,\n  title={First paper},\n  doi={10.1234/alpha}\n}\n@article{beta,\n  title={Second copy},\n  doi={https://doi.org/10.1234/alpha}\n}"
  }
}, solve };
