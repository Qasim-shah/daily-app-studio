import {csvRows} from './common.mjs';
function time(raw) {
  const found=raw?.trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!found) throw new Error('Use same-day HH:mm times.');
  return Number(found[1])*60+Number(found[2]);
}
const show=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
function intervals(input) {
  const cells=csvRows(input);
  if (cells.length>400) throw new Error('Use up to 400 rows per list.');
  return cells.map(([raw,a,b,label,...extra])=>{
    const station=raw.trim(),from=time(a),to=time(b);
    if (!station||!label?.trim()||extra.length||from>=to) throw new Error('Use station, start, end and coverage details on each line.');
    return {station,from,to,label:label.trim()};
  });
}
export function solve({needs,staff}) {
  const targets=intervals(needs),assignments=intervals(staff);
  if (targets.some(row=>!/^\d{1,3}$/.test(row.label)||Number(row.label)<1)) throw new Error('Minimum staffing must be a positive whole number.');
  const bounds=[...new Set([...targets,...assignments].flatMap(row=>[row.from,row.to]))].sort((a,b)=>a-b);
  const findings=new Map();
  const record=(type,focus,from,to,detail)=>{
    const id=JSON.stringify([type,focus,detail]),previous=findings.get(id)||[];
    if (previous.length&&previous.at(-1).to===from) previous.at(-1).to=to;
    else previous.push({type,focus,from,to,detail});
    findings.set(id,previous);
  };
  for (let i=0;i<bounds.length-1;i++) {
    const from=bounds[i],to=bounds[i+1],active=new Map();
    for (const row of assignments) if (row.from<=from&&row.to>=to) {
      if (!active.has(row.label)) active.set(row.label,new Set());
      active.get(row.label).add(row.station);
    }
    for (const [person,places] of active) if (places.size>1) record('Double-booked',person,from,to,[...places].sort().join(', '));
    const minimum=new Map();
    for (const need of targets) if (need.from<=from&&need.to>=to) minimum.set(need.station,Math.max(Number(need.label),minimum.get(need.station)||0));
    for (const [station,goal] of minimum) {
      const count=[...active.values()].filter(places=>places.size===1&&places.has(station)).length;
      if (count<goal) record('Coverage gap',station,from,to,count+' of '+goal+' available');
    }
  }
  const merged=[...findings.values()].flat().sort((a,b)=>a.from-b.from);
  const gaps=merged.filter(row=>row.type==='Coverage gap').length;
  return {summary:gaps+(gaps===1?' coverage gap':' coverage gaps')+' · '+(merged.length-gaps)+' double-bookings',
    note:'A person assigned to two stations at once is excluded from both coverage totals during the conflict.',
    columns:['Finding','Station or person','Window','Detail'],rows:merged.map(item=>[item.type,item.focus,show(item.from)+'–'+show(item.to),item.detail])};
}

export const app = { ...{
  "slug": "coverage-roster",
  "title": "Coverage Roster",
  "theme": "ink",
  "action": "Review staff coverage",
  "description": "Check a day’s station assignments for staffing gaps and people booked in two places at once.",
  "fields": [
    {
      "id": "needs",
      "label": "Coverage requirements",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One station, start HH:mm, end HH:mm, and minimum people per line."
    },
    {
      "id": "staff",
      "label": "Assignments",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One station, start, end, and person per line."
    }
  ],
  "sample": {
    "needs": "Desk,09:00,11:00,2",
    "staff": "Desk,09:00,11:00,Al\nDesk,09:00,10:00,Dee"
  },
  "layout": "wide"
}, solve };
