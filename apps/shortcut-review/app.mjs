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
export function solve({input}) {
  const data=csvRows(input);
  if (data.length>500) throw new Error('Use up to 500 shortcut assignments.');
  const entries=data.map(([raw,keys,action,...extra])=>{
    const scope=raw.trim();
    if (!scope||!keys?.trim()||!action?.trim()||extra.length) throw new Error('Every shortcut needs a scope, keys and action.');
    return {scope,domain:scope.toLowerCase(),keys:chord(keys),action:action.trim()};
  });
  const rows=entries.map((a,i)=>{
    const collisions=entries.filter((b,j)=>i!==j&&a.keys===b.keys&&([a.domain,b.domain].includes('global')||a.domain===b.domain));
    return [a.scope,a.keys,a.action,collisions.map(item=>item.scope+': '+item.action).join(' · ')||'—'];
  });
  return {summary:rows.length+' bindings · '+rows.filter(row=>row[3]!=='—').length+' conflict findings',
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
    }
  ],
  "sample": {
    "input": "Global,Ctrl+K,Command menu\nEditor,Control+K,Toggle notes\nPreview,Alt+P,Print preview"
  }
}, solve };
