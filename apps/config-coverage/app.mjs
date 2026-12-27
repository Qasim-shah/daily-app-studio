function names(source) {
  if (!source.trim()) throw new Error('Enter variable names on both sides.');
  const result=new Map();
  for (const [i,line] of source.split(/\r?\n/).entries()) {
    const text=line.trim();
    if (!text||text.startsWith('#')) continue;
    const match=text.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)(?:\s*=.*|\s*#.*|\s*)$/);
    if (!match) throw new Error('Unsupported variable declaration on line '+(i+1)+'. Use a key-only list or one assignment per line.');
    if (!result.has(match[1])) result.set(match[1], []);
    result.get(match[1]).push(i + 1);
  }
  if (!result.size) throw new Error('At least one valid variable name is required on both sides.');
  return result;
}
export function solve({reference,current,report="names"}) {
  const base=names(reference),candidate=names(current);
  const variables=[...new Set([...base.keys(),...candidate.keys()])].sort();
  const spellings = new Map();
  for (const name of variables) {
    const folded = name.toUpperCase();
    if (!spellings.has(folded)) spellings.set(folded, []);
    spellings.get(folded).push(name);
  }
  const collisions = [...spellings.values()].filter(group => group.length > 1).length;
  let differences=0;
  const rows=variables.map(name=>{
    const notes=[];
    if (!base.has(name)) notes.push('Only in current');
    if (!candidate.has(name)) notes.push('Missing in current');
    if (base.get(name)?.length > 1) notes.push('Repeated in reference');
    if (candidate.get(name)?.length > 1) notes.push('Repeated in current');
    if (notes.length) differences++;
    if (report === 'lines') {
      const variants = spellings.get(name.toUpperCase());
      if (variants.length > 1) notes.push('Check letter case');
      return [name, base.get(name)?.join(', ') || '—', candidate.get(name)?.join(', ') || '—',
        notes.join(' · ') || 'Present on both sides'];
    }
    return [name,notes.join(' · ')||'Present on both sides'];
  });
  return {summary:rows.length+' variable names · '+differences+' differences',
    plan: {
      facts: [['Reference keys', base.size], ['Current keys', candidate.size], ['Case conflicts', collisions]],
      advice: collisions ? 'The line report flags names that differ only in letter case. Check which spelling the application expects.'
        : 'The line report lists every declaration, counting comments and empty lines in the original numbering.'
    },
    note:'Comparison is case-sensitive. Reports omit assignment values. Use key-only input to keep values out of notebook snapshots.',
    columns:report === 'lines' ? ['Name','Reference lines','Current lines','Status'] : ['Name','Status'],rows};
}

export const app = { ...{
  "slug": "config-coverage",
  "title": "Config Coverage",
  "theme": "ink",
  "action": "Compare key names",
  "description": "Find which dotenv variable names are shared, missing, or repeated between two local text files.",
  "fields": [
    {
      "id": "reference",
      "label": "Reference keys",
      "kind": "area",
      "file": ".env,.txt",
      "help": "Paste names only. Leave secrets out of the input."
    },
    {
      "id": "current",
      "label": "Current keys",
      "kind": "area",
      "file": ".env,.txt",
      "help": "Paste names only, one per line."
    },
    {id:'report',label:'Report',initial:'names',options:[['names','Key comparison'],['lines','Lines and letter case']]}
  ],
  "sample": {
    "reference": "SERVER_PORT=\nFEATURE_MODE=\nPRODUCT_NAME=",
    "current": "SERVER_PORT=3000\nPRODUCT_NAME=Demo\nAPP_LABEL=Demo"
  },
  "layout": "wide"
}, solve };
