import {csvRows} from './common.mjs';
const modifiers=['Ctrl','Alt','Shift','Meta'];
const aliases={control:'Ctrl',ctrl:'Ctrl',option:'Alt',alt:'Alt',shift:'Shift',meta:'Meta',cmd:'Meta',command:'Meta',win:'Meta'};
function chord(text) {
  const groups=text.trim().split(/\s+/);
  if (groups.length>3) throw new Error('Use up to three key presses per chord.');
  return groups.map(group=>{
    const parts=group.split('+'), key=parts.pop();
    const flags=parts.map(name=>Object.hasOwn(aliases,name.toLowerCase())?aliases[name.toLowerCase()]:null);
    if (!/^[A-Za-z\d.-]+$/.test(key)||flags.some(value=>!value)||new Set(flags).size!==flags.length) throw new Error('Use key names such as Ctrl+K or Ctrl+K Ctrl+S.');
    return [...modifiers.filter(value=>flags.includes(value)),key.length===1?key.toUpperCase():key.toLowerCase()].join('+');
  }).join(' ');
}
export function solve({input, report = 'exact'}) {
  const data=csvRows(input);
  if (data.length>500) throw new Error('Use up to 500 shortcut assignments.');
  const entries=data.map(([raw,keys,action,...extra])=>{
    const scope=raw.trim();
    if (!scope||!keys?.trim()||!action?.trim()||extra.length) throw new Error('Every shortcut needs a scope, keys and action.');
    return {scope,domain:scope.toLowerCase(),keys:chord(keys),action:action.trim()};
  });
  // Keep one row per binding so a large conflict cluster stays readable.
  let identical = 0, ambiguous = 0;
  const exactMatches = [];
  const audit = entries.map((a, i) => {
    const same = [], shorter = [], longer = [];
    entries.forEach((b, j) => {
      if (i === j || (a.domain !== b.domain && a.domain !== 'global' && b.domain !== 'global')) return;
      if (a.keys === b.keys) same.push(j + 1);
      else if (a.keys.startsWith(b.keys + ' ')) shorter.push(j + 1);
      else if (b.keys.startsWith(a.keys + ' ')) longer.push(j + 1);
    });
    exactMatches.push(same);
    if (same.length) identical++;
    if (shorter.length || longer.length) ambiguous++;
    return [i + 1, a.scope, a.keys, a.action, same.join(', ') || '—', shorter.join(', ') || '—', longer.join(', ') || '—'];
  });
  const plan = {
    facts: [['Bindings', entries.length], ['Exact conflicts', identical], ['Prefix overlaps', ambiguous]],
    advice: ambiguous ? 'A shorter chord may trigger before a longer sequence finishes. Check the listed record numbers and how your app handles timeouts.'
      : 'No overlapping chord prefixes found in these scopes. Global assignments apply to every scope.'
  };
  if (report === 'sequences') return {
    summary: ambiguous + (ambiguous === 1 ? ' binding with a prefix overlap' : ' bindings with prefix overlaps'), plan,
    note: 'Numbers refer to input records beginning at 1. A dash means no overlapping assignment in that category.',
    columns: ['Record','Scope','Chord','Action','Same chord','Shorter prefixes','Longer sequences'], rows: audit
  };
  const rows=entries.map((a,i)=>{
    const collisions = exactMatches[i].map(record => entries[record - 1]);
    return [a.scope,a.keys,a.action,collisions.map(item=>item.scope+': '+item.action).join(' · ')||'—'];
  });
  return {plan, summary:rows.length+' bindings · '+rows.filter(row=>row[3]!=='—').length+' conflict findings',
    note:'This checks identical chords in declared scopes. It treats Global as overlapping every scope.',
    columns:['Scope','Normalized chord','Action','Conflicts with'],rows};
}

export const app = { ...{
  "slug": "shortcut-review",
  "title": "Shortcut Review",
  "theme": "ink",
  "action": "Review key collisions",
  "description": "Compare shortcut chords in one project and flag assignments that share the same scope or a global binding.",
  "fields": [
    {
      "id": "input",
      "label": "Shortcut assignments",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One scope, key chord, and action per line. Separate consecutive chords with a space."
    },
    {id:'report',label:'Report',wide:true,initial:'exact',options:[['exact','Matching chords'],['sequences','Sequence overlaps']]}
  ],
  "sample": {
    "input": "Global,Ctrl+K,Command menu\nEditor,Control+K,Toggle notes\nPreview,Alt+P,Print preview\nEditor,Ctrl+K Ctrl+S,Save all"
  }
}, solve };
