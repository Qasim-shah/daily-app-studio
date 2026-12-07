export function solve({notes}) {
  if (!notes.trim()) throw new Error('Paste Markdown meeting notes.');
  const rows=[];
  let open=0;
  let fence=null;
  for (const [i,line] of notes.split(/\r?\n/).entries()) {
    const marker=line.match(/^\s*(\x60{3,}|~{3,})(.*)$/);
    if (marker) {
      if (!fence) fence=marker[1];
      else if (marker[1][0]===fence[0]&&marker[1].length>=fence.length&&!marker[2].trim()) fence=null;
      continue;
    }
    if (fence) continue;
    const match=line.match(/^\s*(?:[-*+]|\d+[.)])\s+\[([ xX])\]\s+(.*)$/);
    if (!match) continue;
    const [title,owner='',date='',...extra]=match[2].split('|').map(value=>value.trim());
    if (!title||extra.length) throw new Error('Check the checklist format on line '+(i+1)+'.');
    if (date) {
      const utc=Date.parse(date+'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==date) throw new Error('Use a valid date on line '+(i+1)+'.');
    }
    const complete=match[1].toLowerCase()==='x';
    if (!complete) open++;
    rows.push([title,owner,date,complete?'Done':owner?'Open':'Open · owner needed']);
  }
  return {summary:rows.length+' action items · '+open+' open',note:'Checklist items inside code fences are ignored.',columns:['Task','Owner','Due date','Status'],rows};
}

export const app = { ...{
  "slug": "action-minutes",
  "title": "Action Minutes",
  "theme": "berry",
  "action": "Collect action items",
  "description": "Extract assigned checklist items from Markdown meeting notes into a handoff CSV.",
  "fields": [
    {
      "id": "notes",
      "label": "Markdown notes",
      "kind": "area",
      "file": ".md,.txt",
      "help": "Use - [ ] Task | owner | YYYY-MM-DD. Owner and date can be blank."
    }
  ],
  "sample": {
    "notes": "# Wrap-up\n- [x] Confirm arrival | Kai | 2026-12-07\n- [ ] Send photos | Min | 2026-12-09\n- [ ] Choose route | | 2026-12-10"
  }
}, solve };
