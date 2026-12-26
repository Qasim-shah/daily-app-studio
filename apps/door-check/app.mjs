import {table,columnIndex} from './common.mjs';
export async function solve({input,event}) {
  const data=table(input,'Event roster'),name=columnIndex(data.columns,'Name'),id=columnIndex(data.columns,'ID');
  if (!event.trim()||event.length>120||!data.rows.length||data.rows.length>200) throw new Error('Use an event name and 1 to 200 attendees.');
  const seen=new Set();
  const records=data.rows.map(row=>{
    const key=row[id].trim(),person=row[name].trim();
    if (!key||!person||seen.has(key)) throw new Error('Every attendee needs a name and a unique ID.');
    seen.add(key);
    return [key,person];
  });
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([event.trim(),records])));
  const key='app-studio.door-check.'+Array.from(new Uint8Array(hash),part=>part.toString(16).padStart(2,'0')).join('');
  return {summary:records.length+' attendees on the roster',note:'Search by ID or name and filter by arrival. Reopen the same event and roster to resume.',
    checkGrid:{records,days:['Arrived'],key,label:'Attendance',progressMode:'attendance'}};
}

export const app = { ...{
  "slug": "door-check",
  "title": "Door Check",
  "theme": "blue",
  "action": "Open check-in sheet",
  "description": "Check people in from an event roster and export attendance for handoff.",
  "fields": [
    {
      "id": "input",
      "label": "Event roster",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use the ID and Name headers."
    },
    {
      "id": "event",
      "label": "Event name",
      "initial": "Doors"
    }
  ],
  "sample": {
    "input": "ID,Name\nR01,Sadie\nR02,Morgan\nR03,June",
    "event": "Studio open house"
  }
}, solve };
