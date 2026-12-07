function names(source) {
  if (!source.trim()) throw new Error('Enter variable names on both sides.');
  const result=new Map();
  for (const [i,line] of source.split(/\r?\n/).entries()) {
    const text=line.trim();
    if (!text||text.startsWith('#')) continue;
    const match=text.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)(?:\s*=.*|\s*#.*|\s*)$/);
    if (!match) throw new Error('Unsupported variable declaration on line '+(i+1)+'. Use a key-only list or one assignment per line.');
    result.set(match[1],(result.get(match[1])||0)+1);
  }
  if (!result.size) throw new Error('At least one valid variable name is required on both sides.');
  return result;
}
export function solve({reference,current}) {
  const base=names(reference),candidate=names(current);
  const variables=[...new Set([...base.keys(),...candidate.keys()])].sort();
  let differences=0;
  const rows=variables.map(name=>{
    const notes=[];
    if (!base.has(name)) notes.push('Only in current');
    if (!candidate.has(name)) notes.push('Missing in current');
    if ((base.get(name)||0)>1) notes.push('Repeated in reference');
    if ((candidate.get(name)||0)>1) notes.push('Repeated in current');
    if (notes.length) differences++;
    return [name,notes.join(' · ')||'Present on both sides'];
  });
  return {summary:rows.length+' variable names · '+differences+' differences',
    note:'Results and downloads include variable names and status only.',
    columns:['Name','Status'],rows};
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
      "help": "Paste a key-only list or a simple dotenv template."
    },
    {
      "id": "current",
      "label": "Current keys",
      "kind": "area",
      "file": ".env,.txt",
      "help": "A key-only list or one assignment per line."
    }
  ],
  "sample": {
    "reference": "SERVER_PORT=\nFEATURE_MODE=\nPRODUCT_NAME=",
    "current": "SERVER_PORT=3000\nPRODUCT_NAME=Demo\nAPP_LABEL=Demo"
  },
  "layout": "wide"
}, solve };
