import { csvRows } from './common.mjs';

function parse(time) {
  const result = time.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!result) throw new Error('Enter 24-hour times such as 18:30.');
  return Number(result[1]) * 60 + Number(result[2]);
}
function display(time) {
  const days = Math.floor(time / 1440);
  const hours = String(Math.floor((time % 1440) / 60)).padStart(2, '0');
  const mins = String(time % 60).padStart(2, '0');
  return hours + ':' + mins + (days ? ' (+' + days + (days === 1 ? ' day)' : ' days)') : '');
}

export function solve({ segments, start, stop, view }) {
  const beginning = parse(start);
  let hard = stop ? parse(stop) : null;
  if (hard !== null && hard < beginning) hard += 1440;
  const values = csvRows(segments);
  if (values.length > 100) throw new Error('Use up to 100 agenda items.');
  let next = beginning;
  const rows = values.map(([title, minutes, owner = '', ...extra], index) => {
    const length = Number(minutes);
    if (!title.trim() || !Number.isInteger(length) || length < 1 || length > 480 || extra.length) throw new Error('Line ' + (index + 1) + ' needs a segment and 1 to 480 minutes.');
    const from = next;
    next += length;
    return [title, display(from), display(next), length, owner];
  });
  const note = hard === null ? '' : next > hard ? 'Runs ' + (next - hard) + ' minutes past the hard stop.' :
    next === hard ? 'Ends at the hard stop.' : (hard - next) + ' minutes remain before the hard stop.';
  const total = next - beginning;
  const over = hard === null ? 0 : Math.max(0,next-hard);
  const plan = {
    facts: [['Planned',total+' min'], ['Scheduled end',display(next)], [over ? 'Overrun' : 'Buffer',hard === null ? 'No limit' : Math.abs(hard-next)+' min']],
    advice: over ? 'Review the shorter option with each lead before changing the agenda.' : hard === null ? 'Add a hard stop to check your available time.' : 'Your agenda fits the available time.'
  };
  if (view === 'fit') {
    if (hard === null) throw new Error('Enter a hard stop to prepare a shorter agenda.');
    if (hard-beginning < rows.length) throw new Error('Allow at least one minute per segment or remove items.');
    // Distribute cuts proportionally after reserving a minute for every item.
    const weight = total - rows.length;
    const cuts = rows.map((row,i) => {
      const scaled = (row[3]-1)*over;
      return {i, minutes:weight ? Math.floor(scaled/weight) : 0, remainder:weight ? scaled%weight : 0};
    });
    const left = over-cuts.reduce((sum,cut)=>sum+cut.minutes,0);
    for (const cut of [...cuts].sort((a,b)=>b.remainder-a.remainder).slice(0,left)) cut.minutes++;
    let cursor = beginning;
    const adjusted = rows.map(([title,,,length,lead],i) => {
      const from = cursor, cut = cuts[i].minutes;
      cursor += length-cut;
      return [title,display(from),display(cursor),length-cut,cut,lead];
    });
    return {
      summary: 'Proposed finish ' + display(cursor) + ' · ' + over + ' minutes saved',
      plan: {
        facts: [['Adjusted', (cursor-beginning)+' min'], ['Proposed end',display(cursor)], ['Buffer',(hard-cursor)+' min']],
        advice: over ? 'Check the proposed cuts, including breaks. The original durations stay in your inputs.' : 'No cuts needed.'},
      note:'Original end ' + display(next) + '. Cuts are proportional to time above one minute per segment.',
      columns:['Segment','Starts','Ends','Minutes','Cut (min)','Lead'],rows:adjusted
    };
  }
  return {
    plan,
    summary: rows.length + ' segments · ' + (next - beginning) + ' minutes · Ends ' + display(next),
    note,
    columns: ['Segment', 'Starts', 'Ends', 'Minutes', 'Lead'], rows
  };
}
export const app = {
  slug: 'run-sheet', title: 'Run Sheet', theme: 'blue', action: 'Build run sheet',
  description: 'Build a timed run of show and check whether your agenda fits the venue’s hard stop.',
  fields: [
    { id: 'segments', label: 'Agenda items', kind: 'area', help: 'One segment, minutes, and optional lead per line. Include breaks as their own segments.' },
    { id: 'start', label: 'Event start', kind: 'time' },
    { id: 'stop', label: 'Hard stop', kind: 'time', help: 'Optional. An earlier clock time is interpreted as the next day.' },
    { id:'view', label:'Agenda view', initial:'original', options:[['original','Original timing'],['fit','Fit to hard stop']] }
  ],
  sample: { segments: 'Doors,20,Front desk\nWelcome,10,Host\nPanel,50,Moderator\nBreak,10\nWorkshop,40,Facilitator', start: '18:00', stop: '20:00' },
  solve
};
