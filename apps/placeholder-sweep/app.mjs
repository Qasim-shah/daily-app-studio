const patterns = [
  ['Template field', /\{\{\s*[A-Za-z_][\w .:/-]{0,100}\s*\}\}/g],
  ['Editorial marker', /\b(?:TODOCS|TODO|FIXME|TBD|TBC|TK)\b/g],
  ['Bracket prompt', /\[(?:INSERT|ADD|CHOOSE|REPLACE|CLIENT|COMPANY|YOUR|DATE|NAME|SIGN HERE)\b[^\]\r\n]{0,100}\](?![([])/gi]
];

export function solve({ draft, ignore, code }) {
  if (!draft.trim()) throw new Error('Paste a draft or open a text file.');
  const exceptions = new Set(ignore.split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean));
  const rows = [];
  let fenced = null;
  const lines = draft.split(/\r\n|\r|\n/);
  for (const [index,line] of lines.entries()) {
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
    const findings = patterns.flatMap(([kind,pattern]) =>
      [...line.matchAll(pattern)].filter(match => !exceptions.has(match[0])).map(match => ({ kind,match })));
    findings.sort((a,b) => a.match.index - b.match.index);
    for (const { kind, match } of findings) {
      const position = match.index;
      const before = line.slice(Math.max(position - 30,0),position);
      const after = line.slice(position + match[0].length,position + match[0].length + 30);
      rows.push([index + 1,Array.from(line.slice(0,position)).length + 1,kind,match[0],before + match[0] + after]);
      if (rows.length > 2000) throw new Error('More than 2,000 findings. Check a smaller section of the draft.');
    }
  }
  return {
    summary: rows.length + (rows.length === 1 ? ' placeholder to review' : ' placeholders to review'),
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
    {id:'code',label:'Markdown fenced code',initial:'skip',options:[['skip','Skip fenced code blocks'],['include','Check every line']]}
  ],
  sample:{draft:'Hello {{client_name}},\n\nReview the [INSERT pricing summary] this week.\nTODO: Add a delivery date.\n\n~~~txt\nTODO in a sample\n~~~',
    ignore:'',code:'skip'},
  solve
};
