import { csvRows } from './common.mjs';
const minutes = value => {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Use a valid 24-hour time such as 09:30.');
  const [h,m]=value.split(':').map(Number); return h*60+m;
};
const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
const escaped = text => text.replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n');
function folded(line) {
  const encoder=new TextEncoder();
  const parts=[];
  let current='', bytes=0;
  for (const char of line) {
    const size=encoder.encode(char).length;
    if (bytes+size>75) { parts.push(current); current=' '; bytes=1; }
    current+=char; bytes+=size;
  }
  return [...parts,current].join('\r\n');
}
export async function solve({blocks,date,offset}) {
  const local=Date.parse(date+'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(local)||new Date(local).toISOString().slice(0,10)!==date) {
    throw new Error('Choose a valid local date.');
  }
  const match=offset.trim().replace(/^−/,'-').match(/^([+-])([01]\d):([0-5]\d)$/);
  if (!match||Number(match[2])*60+Number(match[3])>840) throw new Error('Enter an offset such as -05:00, within 14 hours of UTC.');
  const tz=(Number(match[2])*60+Number(match[3]))*(match[1]==='-'?-1:1);
  const input=csvRows(blocks);
  if (input.length>300) throw new Error('Use up to 300 time blocks.');
  const entries=[];
  const rows=[];
  const created=stamp(Date.now());
  const seen=new Set();
  for (const [from,end,title,...more] of input) {
    const a=minutes(from.trim()),b=minutes(end?.trim());
    if (!title?.trim()||more.length||b<=a) throw new Error('Every block needs a title and an end after its start on the same day.');
    const start=stamp(local+(a-tz)*60_000),stop=stamp(local+(b-tz)*60_000);
    const fingerprint=JSON.stringify([start,stop,title.trim()]);
    if (seen.has(fingerprint)) throw new Error('Remove the repeated time block for '+title+'.');
    seen.add(fingerprint);
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(fingerprint));
    const uid=Array.from(new Uint8Array(hash).slice(0,16),n=>n.toString(16).padStart(2,'0')).join('')+'@app-studio';
    entries.push('BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+created,'DTSTART:'+start,'DTEND:'+stop,'SUMMARY:'+escaped(title.trim()),'END:VEVENT');
    rows.push([title.trim(),from.trim(),end.trim(),start]);
  }
  const body=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//App Studio//Calendar Blocks//EN','CALSCALE:GREGORIAN',...entries,'END:VCALENDAR'].map(folded).join('\r\n')+'\r\n';
  return {summary:rows.length+' events ready for import',note:'The chosen offset is applied to every event in this file.',
    columns:['Event','Local start','Local end','UTC start'],rows,artifact:{extension:'ics',body,type:'text/calendar;charset=utf-8'}};
}

export const app = { ...{
  "slug": "calendar-blocks",
  "title": "Calendar Blocks",
  "theme": "green",
  "action": "Make calendar file",
  "description": "Turn a day plan into calendar events using a fixed UTC offset.",
  "fields": [
    {
      "id": "blocks",
      "label": "Time blocks",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One start time, end time, and title per line. Use 24-hour times."
    },
    {
      "id": "date",
      "label": "Local date",
      "kind": "date"
    },
    {
      "id": "offset",
      "label": "UTC offset",
      "initial": "-05:00",
      "help": "Choose the offset for that date, such as −05:00 or +01:00."
    }
  ],
  "sample": {
    "blocks": "09:00,10:15,Research\n10:15,11:00,\"Draft, edit & review\"",
    "date": "2026-12-07",
    "offset": "-05:00"
  }
}, solve };
