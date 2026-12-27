import {csvRows} from './common.mjs';
const day=86_400_000;
function date(input) {
  const epoch=Date.parse(input+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)||!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(0,10)!==input) throw new Error('Use valid YYYY-MM-DD dates.');
  return epoch;
}
function clock(text,stop=false) {
  if (stop&&text==='24:00') return 1440;
  const found=text?.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!found) throw new Error('Use clock times such as 09:30.');
  return Number(found[1])*60+Number(found[2]);
}
function instant(raw) {
  const value=raw?.trim().match(/^(\S+)[ T](\d{2}:\d{2})$/);
  if (!value) throw new Error('Enter ticket timestamps as YYYY-MM-DD HH:mm.');
  return date(value[1])+clock(value[2])*60000;
}
export function solve({tickets,open,close,closed,target = '60',report}) {
  const start=clock(open),end=clock(close,true);
  if (end<=start) throw new Error('The service closes after it opens.');
  const holidays=new Set(closed.split(/\r?\n/).map(value=>value.trim()).filter(Boolean).map(date));
  const limit = Number(target);
  if (!Number.isInteger(limit) || limit < 1 || limit > 10080) throw new Error('Set a reply target between 1 and 10,080 staffed minutes.');
  let total=0;
  const detail = [];
  let late = 0;
  const source=csvRows(tickets);
  if (source.length>500) throw new Error('Use up to 500 ticket rows.');
  const rows=source.map(([id,arrival,reply,...other])=>{
    const from=instant(arrival),to=instant(reply);
    if (!id.trim()||other.length||to<from||to-from>366*day) throw new Error('Use a ticket name and a reply no earlier than arrival, within one year.');
    let minutes=0;
    for (let current=Math.floor(from/day)*day;current<=to;current+=day) {
      const weekday=new Date(current).getUTCDay();
      if (!weekday||weekday===6||holidays.has(current)) continue;
      const overlap=Math.max(0,Math.min(to,current+end*60000)-Math.max(from,current+start*60000));
      minutes+=overlap/60000;
    }
    total+=minutes;
    if (minutes > limit) late++;
    const elapsed = (to - from) / 60000;
    detail.push([id.trim(), elapsed, elapsed - minutes, minutes, Math.max(0, minutes - limit),
      minutes > limit ? 'Late' : 'Within target']);
    return [id.trim(),minutes,Math.floor(minutes/60)+' h '+minutes%60+' min'];
  });
  const plan = {
    facts: [['Within target', rows.length - late], ['Late replies', late], ['Target (min)', limit]],
    gauge: [(rows.length - late) + ' of ' + rows.length + ' replies within target', rows.length - late, rows.length],
    advice: 'The target uses staffed minutes only. Open the reply audit to compare clock time, time outside service hours and minutes over target.'
  };
  if (report === 'detail') return {
    summary: 'Replies over target · ' + late + ' of ' + rows.length,
    plan, note: 'All durations are in minutes on a single local clock. Equal to target counts as on time. No daylight saving adjustment is applied.',
    columns: ['Ticket','Clock time','Outside hours','Staffed','Over target','Result'], rows: detail
  };
  return {plan, summary:rows.length+' tickets · '+total+' staffed minutes',
    note:'Enter timestamps using the service desk’s local clock and use one daily schedule for the report.',
    columns:['Ticket','Staffed minutes','Staffed time'],rows};
}

export const app = { ...{
  "slug": "support-window",
  "title": "Support Window",
  "theme": "plum",
  "action": "Count service hours",
  "description": "Count staffed minutes between a ticket’s arrival and first reply, excluding weekends and chosen closures.",
  "fields": [
    {
      "id": "tickets",
      "label": "Ticket times",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One ticket, arrival YYYY-MM-DD HH:mm, and first reply in the same format."
    },
    {
      "id": "open",
      "label": "Service opens",
      "initial": "09:00"
    },
    {
      "id": "close",
      "label": "Service closes",
      "initial": "17:00"
    },
    {
      "id": "closed",
      "label": "Closed dates",
      "kind": "area",
      "file": ".txt",
      "help": "One YYYY-MM-DD date per line. Optional."
    },
    {id:'target',label:'Reply target (staffed minutes)',initial:'60'},
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Service hours'], ['detail', 'Reply audit']] }
  ],
  "sample": {
    "tickets": "T-4,2026-12-04 16:30,2026-12-07 09:30\nT-5,2026-12-07 07:00,2026-12-07 09:15",
    "open": "09:00",
    "close": "17:00",
    "closed": ""
  },
  "layout": "wide"
}, solve };
