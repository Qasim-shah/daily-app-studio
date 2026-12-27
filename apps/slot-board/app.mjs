import {table,columnIndex} from './common.mjs';
export function solve({input,required,quorum = '', report}) {
  const data=table(input,'Availability replies');
  const name=columnIndex(data.columns,'Person'), options=columnIndex(data.columns,'Available');
  const people=new Set(), slots=new Map();
  for (const row of data.rows) {
    const person=row[name].trim();
    if (!person||people.has(person)) throw new Error('Give each response a unique attendee name.');
    people.add(person);
    for (const slot of new Set(row[options].split('|').map(s=>s.trim()).filter(Boolean))) {
      if (!slots.has(slot)) slots.set(slot,new Set());
      slots.get(slot).add(person);
    }
  }
  const need=[...new Set(required.split('|').map(s=>s.trim()).filter(Boolean))];
  if (need.some(person=>!people.has(person))) throw new Error('Every required attendee must have a row in the poll.');
  if (!slots.size||slots.size*people.size>20_000) throw new Error('Provide at least one proposed slot and limit the poll to 20,000 attendee-slot combinations.');
  const results=[...slots].map(([slot,yes])=>{
    const needed=need.filter(person=>!yes.has(person));
    return {slot,yes,needed};
  }).sort((a,b)=>a.needed.length-b.needed.length||b.yes.size-a.yes.size);
  const qualifies=results.filter(row=>!row.needed.length).length;
  const threshold = quorum.trim() ? Number(quorum) : 1;
  if (!Number.isInteger(threshold) || threshold < 1 || threshold > people.size) {
    throw new Error('Enter a minimum attendance between 1 and ' + people.size + '.');
  }
  const suitable = results.filter(r => !r.needed.length && r.yes.size >= threshold);
  const best = suitable[0];
  const plan = {
    facts: [['Respondents', people.size], ['Required people', need.length], ['Eligible slots', suitable.length]],
    advice: best ? 'Highest attendance with all requirements met · ' + best.slot + '. Ties follow poll order.'
      : 'No slot meets both conditions. Check the required names and the minimum attendance.'
  };
  if (report === 'detail') return {
    plan, summary: 'Slots meeting both conditions · ' + suitable.length + ' of ' + results.length,
    note: 'The number still needed includes required people. A required attendee also counts toward the minimum.',
    columns: ['Slot','Available','Still needed','Missing required people','Status'],
    rows: results.map(({slot, yes, needed}) => {
      const shortfall = Math.max(needed.length, threshold - yes.size);
      return [slot, yes.size, shortfall, needed.join(', ') || '—', shortfall ? 'Short' : 'Eligible'];
    })
  };
  const rows=results.map(({slot,yes,needed})=>[slot,yes.size,[...yes].join('; '),[...people].filter(person=>!yes.has(person)).join('; '),
    needed.length?'Needs '+needed.join('; '):need.length?'All required available':'No required attendees']);
  return {plan, note:'The attendance table checks required names. The quorum report also applies the minimum attendance.', summary:slots.size+' meeting slots · '+qualifies+(qualifies===1?' meets requirements':' meet requirements'),columns:['Slot','Available','Attending','Unavailable','Requirements'],rows};
}

export const app = { ...{
  "slug": "slot-board",
  "title": "Slot Board",
  "theme": "green",
  "action": "Find poll leaders",
  "description": "Compare availability votes and see which attendees are missing from each proposed slot.",
  "fields": [
    {
      "id": "input",
      "label": "Availability replies",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "CSV with Person and Available headers. Separate selected slots with |."
    },
    {
      "id": "required",
      "label": "Required attendees",
      "help": "Optional. Separate attendee names with |."
    },
    {id:'quorum',label:'Minimum attendance',initial:'1'},
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Attendee list'], ['detail', 'Quorum check']] }
  ],
  "sample": {
    "input": "Person,Available\nTara,Monday lunch|Friday tea\nIra,Monday lunch\nKai,Friday tea",
    "required": "Ira"
  }
}, solve };
