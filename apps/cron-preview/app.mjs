function picks(raw,min,max,weekday=false) {
  const allowed=new Set();
  for (const part of raw.split(',')) {
    const match=part.match(/^(\*|\d+|\d+-\d+)(?:\/(\d+))?$/);
    if (!match) throw new Error('Use numeric cron fields, ranges, lists and steps.');
    const bounds=match[1]==='*'?[min,max]:match[1].split('-').map(Number);
    const first=bounds[0],last=bounds[1]??first,step=Number(match[2]||1);
    if (first<min||last>max||last<first||step<1||step>max-min+1||(match[2]&&bounds.length===1)) throw new Error('A cron field is outside its supported range.');
    for (let i=first;i<=last;i+=step) allowed.add(weekday&&i===7?0:i);
  }
  return allowed;
}
export function solve({expression,after,runs,days='366'}) {
  const parts=expression.trim().split(/\s+/),count=Number(runs);
  const start=Date.parse(after+':00Z');
  if (parts.length!==5||!Number.isInteger(count)||count<1||count>50||!Number.isFinite(start)||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(after)||new Date(start).toISOString().slice(0,16)!==after) throw new Error('Enter a five-field cron expression, UTC starting time and 1 to 50 occurrences.');
  const [minute,hour,dom,month,dow]=[picks(parts[0],0,59),picks(parts[1],0,23),picks(parts[2],1,31),picks(parts[3],1,12),picks(parts[4],0,7,true)];
  const rows=[];
  let previous=start;
  if (!['366','1461'].includes(days)) throw new Error('Choose a search range.');
  const day=86_400_000;
  const limit=Math.min(start+Number(days)*day,Date.parse('9999-12-31T23:59:00Z'));
  for (let t=Math.floor(start/day)*day;t<=limit&&rows.length<count;t+=day) {
    const date=new Date(t);
    const a=dom.has(date.getUTCDate()), b=dow.has(date.getUTCDay());
    const matches=parts[2]==='*'?b:parts[4]==='*'?a:a||b;
    if (!matches||!month.has(date.getUTCMonth()+1)) continue;
    for (let h=0;h<24&&rows.length<count;h++) if (hour.has(h)) for (let m=0;m<60&&rows.length<count;m++) if (minute.has(m)) {
      const when=t+(h*60+m)*60000;
      if (when<=start||when>limit) continue;
      rows.push([rows.length+1,new Date(when).toISOString().slice(0,16).replace('T',' ')+' UTC',(when-previous)/60000]);
      previous=when;
    }
  }
  const through=new Date(limit).toISOString().slice(0,16).replace('T',' ');
  const note = (rows.length<count ? 'No further matches through '+through+' UTC. ' : '') +
    (rows.length<count && days==='366' && limit===start+366*day ? 'Try the four-year search for rare dates. ' : '') +
    'Either day field can match when both are restricted.';
  return {summary:rows.length+(rows.length===1?' upcoming occurrence':' upcoming occurrences'),note,
    columns:['Occurrence','Time','Minutes since prior run or start'],rows};
}

export const app = { ...{
  "slug": "cron-preview",
  "title": "Cron Preview",
  "theme": "blue",
  "action": "Preview next runs",
  "description": "Preview the next UTC run times for a standard five-field cron schedule.",
  "fields": [
    {
      "id": "expression",
      "label": "Cron expression",
      "help": "Minute, hour, day of month, month, weekday. Numeric lists and ranges are supported."
    },
    {
      "id": "after",
      "label": "After this UTC time",
      "kind": "datetime-local"
    },
    {
      "id": "runs",
      "label": "Occurrences",
      "kind": "number",
      "initial": "8"
    },
    {
      "id": "days",
      "label": "Search ahead",
      "initial": "366",
      "options": [["366","366 days"],["1461","Four years (1,461 days)"]]
    }
  ],
  "sample": {
    "expression": "30 9 * * 1-5",
    "after": "2026-12-07T08:00",
    "runs": "3",
    "days": "366"
  }
}, solve };
