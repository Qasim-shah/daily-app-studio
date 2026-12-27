import {csvRows} from './common.mjs';
function list(input,label) {
  const names=new Set();
  return csvRows(input).map(([text,number,tags='',...extra])=>{
    const name=text.trim(),size=Number(number);
    if (!name||names.has(name)||extra.length||!Number.isInteger(size)||size<1||size>10_000) throw new Error(label+' needs unique names and positive whole counts.');
    names.add(name);
    return {name,size,tags:new Set(tags.split('|').map(s=>s.trim().toLowerCase()).filter(Boolean))};
  });
}
export function solve({rooms,sessions,report}) {
  const spaces=list(rooms,'Room list').sort((a,b)=>a.size-b.size);
  const groups=list(sessions,'Sessions');
  if (spaces.length>50||groups.length>80) throw new Error('Use up to 50 rooms and 80 sessions.');
  const bookings=new Map();
  const eligible=groups.map(group=>spaces.filter(room=>group.size<=room.size&&[...group.tags].every(tag=>room.tags.has(tag))));
  function assign(index,seen) {
    for (const room of eligible[index]) {
      if (seen.has(room)) continue;
      seen.add(room);
      if (!bookings.has(room)||assign(bookings.get(room),seen)) {
        bookings.set(room,index);
        return true;
      }
    }
    return false;
  }
  const order=groups.map((group,index)=>({group,index})).sort((a,b)=>eligible[a.index].length-eligible[b.index].length||b.group.size-a.group.size);
  for (const {index} of order) assign(index,new Set());
  const match=new Map([...bookings].map(([room,index])=>[index,room]));
  const rows=groups.map((group,index)=>{
    const room=match.get(index);
    return [group.name,group.size,room?.name||'',room?.size||'',room?'Assigned':eligible[index].length?'Room contention':'No room meets requirements'];
  });
  const noFit = eligible.filter(rooms => !rooms.length).length;
  const plan = {
    facts: [['Assigned', match.size], ['No suitable room', noFit], ['Competing for rooms', groups.length - match.size - noFit]],
    advice: 'Use the room comparison to check missing equipment, extra seats needed and which session already holds each room.'
  };
  if (report === 'detail') {
    const comparison = [];
    for (const [index, group] of groups.entries()) {
      for (const room of spaces) {
        const gap = Math.max(0, group.size - room.size);
        const missing = [...group.tags].filter(tag => !room.tags.has(tag));
        const occupant = bookings.get(room);
        const status = match.get(index) === room ? 'Assigned' : gap || missing.length ? 'Not suitable'
          : occupant === undefined ? 'Available' : 'In use';
        comparison.push([group.name, room.name, gap, missing.join(', ') || '—',
          occupant === undefined ? '—' : groups[occupant].name, status]);
      }
    }
    return {
      plan, summary: comparison.length + (comparison.length === 1 ? ' room and session combination' : ' room and session combinations'),
      note: 'Search a session name to compare its options. Availability reflects the current assignment.',
      columns: ['Session','Room','Seats short','Missing equipment','Booked by','Status'], rows: comparison
    };
  }
  return {plan, summary:groups.length+' sessions · '+match.size+' assigned',note:'Each room can host one session in this assignment.',
    columns:['Session','Attendees','Room','Seats','Status'],rows};
}

export const app = { ...{
  "slug": "room-assign",
  "title": "Room Assign",
  "theme": "blue",
  "action": "Match rooms",
  "description": "Match simultaneous sessions to available rooms by capacity and equipment requirements.",
  "fields": [
    {
      "id": "rooms",
      "label": "Available rooms",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One room, seat count, and optional equipment tags per line. Separate tags with |."
    },
    {
      "id": "sessions",
      "label": "Sessions",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One session, attendee count, and optional required tags per line."
    },
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Assignments'], ['detail', 'Room comparison']] }
  ],
  "sample": {
    "rooms": "Atrium,18,screen\nStudio,25,screen|audio\nLab,12,screen",
    "sessions": "Panel,20,audio\nDemo,15,screen\nLab class,10,screen"
  },
  "layout": "wide"
}, solve };
