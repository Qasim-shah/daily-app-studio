const patterns = [
  ['Template field', /\{\{\s*[A-Za-z_][\w .:/-]{0,100}\s*\}\}/g],
  ['Editorial marker', /\b(?:TODOCS|TODO|FIXME|TBD|TBC|TK)\b/g],
  ['Bracket prompt', /\[(?:INSERT|ADD|CHOOSE|REPLACE|CLIENT|COMPANY|YOUR|DATE|NAME|SIGN HERE)\b[^\]\r\n]{0,100}\](?![([])/gi]
];

export function solve({ draft, ignore, code, custom = '' }) {
  if (!draft.trim()) throw new Error('Paste a draft or open a text file.');
  const exceptions = new Set(ignore.split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean));
  const terms = [...new Set(custom.split(/\r\n|\r|\n/).map(line=>line.trim()).filter(Boolean))];
  if (terms.length > 30 || terms.some(term=>term.length>80)) throw new Error('Use up to 30 custom markers of 80 characters each.');
  const rows = [], locations = [];
  let offset = 0;
  let fenced = null;
  const lines = draft.split(/\r\n|\r|\n/);
  for (const [index,line] of lines.entries()) {
    const start = offset;
    offset += line.length + 1;
    if (code === 'skip') {
      const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
      if (marker) {
        if (!fenced) {
          fenced = marker[1];
          continue;
        }
        if (marker[1][0] === fenced[0] && marker[1].length >= fenced.length && !marker[2].trim()) {
          fenced = null;
          continue;
        }
      }
      if (fenced) continue;
    }
    const findings = [];
    for (const [kind,pattern] of patterns) {
      for (const match of line.matchAll(pattern)) {
        if (!exceptions.has(match[0])) findings.push({kind,match});
        if (findings.length > 4000) throw new Error('Too many matches. Check a smaller section of the draft.');
      }
    }
    for (const term of terms) {
      if (exceptions.has(term)) continue;
      let index = line.indexOf(term);
      while (index !== -1) {
        findings.push({kind:'Custom marker',match:{0:term,index}});
        if (findings.length > 4000) throw new Error('Too many matches. Check a smaller section of the draft.');
        index = line.indexOf(term,index+term.length);
      }
    }
    const seen = new Set();
    let column = 1, previous = 0;
    findings.sort((a,b) => a.match.index - b.match.index);
    for (const { kind, match } of findings) {
      const position = match.index;
      const key = position + ':' + match[0].length;
      if (seen.has(key)) continue;
      seen.add(key);
      column += Array.from(line.slice(previous,position)).length;
      previous = position;
      locations.push({field:'draft',start:start+position,end:start+position+match[0].length,label:kind+' · line '+(index+1)});
      const before = line.slice(Math.max(position - 30,0),position);
      const after = line.slice(position + match[0].length,position + match[0].length + 30);
      rows.push([index + 1,column,kind,match[0],before + match[0] + after]);
      if (rows.length > 2000) throw new Error('More than 2,000 findings. Check a smaller section of the draft.');
    }
  }
  return {
    summary: rows.length + (rows.length === 1 ? ' placeholder to review' : ' placeholders to review'),
    locations,
    plan: {facts:[['Affected lines',new Set(rows.map(row=>row[0])).size],['Distinct markers',new Set(rows.map(row=>row[3])).size],['Custom hits',rows.filter(row=>row[2]==='Custom marker').length]],
      advice: rows.length ? 'Step through the matches, then select one in the original draft to edit it.' : 'No matching placeholders found. Check your exceptions and custom markers before sharing.'},
    note:'Findings include template fields, editorial markers, and common bracket prompts. Use the exact exceptions list for intentional text.',
    columns:['Line','Column','Type','Text','Context'],
    rows
  };
}

export const app = {
  slug:'placeholder-sweep', title:'Placeholder Sweep', theme:'ink', layout:'wide', action:'Find unfinished copy',
  description:'Find unresolved template fields and drafting notes before sharing a Markdown or plain-text document.',
  fields:[
    {id:'draft',label:'Document draft',kind:'area',rows:9,file:'.txt,.md'},
    {id:'ignore',label:'Intentional text (optional)',kind:'area',rows:4,help:'Put each exact placeholder to ignore on its own line.'},
    {id:'code',label:'Markdown fenced code',initial:'skip',options:[['skip','Skip fenced code blocks'],['include','Check every line']]},
    {id:'custom',label:'Custom markers (optional)',kind:'area',rows:3,help:'One exact, case-sensitive phrase per line. Up to 30 markers, 80 characters each.'}
  ],
  sample:{draft:'Hello {{client_name}},\n\nReview the [INSERT pricing summary] this week.\nTODO: Add a delivery date.\n\n~~~txt\nTODO in a sample\n~~~',
    ignore:'',code:'skip',custom:'this week'},
  solve
};
