function minutes(text, allowEnd = false) {
  if (text === '24:00' && allowEnd) return 1440;
  const match = text.match(/^([01]\d|2[0-3]):(00|15|30|45)$/);
  if (!match) throw new Error('Use 24-hour times on 15-minute boundaries, such as 09:30.');
  return Number(match[1]) * 60 + Number(match[2]);
}
function clock(count) {
  return String(Math.floor(count / 60)).padStart(2, '0') + ':' + String(count % 60).padStart(2, '0');
}
function minutesAt(format, time) {
  const parts = format.formatToParts(time);
  const hour = parts.find(part => part.type === 'hour').value;
  const minute = parts.find(part => part.type === 'minute').value;
  return Number(hour) * 60 + Number(minute);
}

export function solve({ date, people, duration, view }) {
  const start = Date.parse(date + 'T00:00:00.000Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(start) || new Date(start).toISOString().slice(0, 10) !== date) throw new Error('Choose a valid UTC date.');
  const required = Number(duration);
  if (![15, 30, 45, 60, 90, 120].includes(required)) throw new Error('Choose a meeting length.');
  const lines = people.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (lines.length < 2 || lines.length > 12) throw new Error('Enter between 2 and 12 participants.');
  const participants = lines.map((line, index) => {
    const parts = line.split(',').map(s => s.trim());
    if (parts.length !== 4 || parts.some(part => !part)) throw new Error('Participant ' + (index + 1) + ' needs a name, time zone, start, and end.');
    const [name, timeZone, from, until] = parts;
    let format, display;
    try {
      format = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      display = new Intl.DateTimeFormat('en-GB', { timeZone, timeZoneName: 'shortOffset', year: 'numeric', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    } catch {
      throw new Error('Unknown time zone for ' + name + '. Use a name such as America/Detroit.');
    }
    const first = minutes(from);
    const last = minutes(until, true);
    if (first === last) throw new Error('Start and end must differ for ' + name + '.');
    return { name, format, display, first, last };
  });
  if (new Set(participants.map(person => person.name)).size !== participants.length) throw new Error('Each participant needs a unique name.');
  function available(time) {
    return participants.every(({ format, first, last }) => {
      const local = minutesAt(format, time);
      return first < last ? local >= first && local < last : local >= first || local < last;
    });
  }
  const rows = [];
  const slots = [];
  let shared = 0;
  let open = null;
  for (let offset = 0; offset <= 1440; offset += 15) {
    const time = start + offset * 60_000;
    // Check both ends of the block so a clock transition inside a block cannot count a closed minute.
    if (offset < 1440 && available(time) && available(time + 14 * 60_000)) {
      open ??= offset;
    } else if (open !== null) {
      const length = offset - open;
      if (length >= required) {
        shared += length;
        for (let i = open; i + required <= offset; i += 15) slots.push(i);
        rows.push([clock(open) + '–' + clock(offset), length, ...participants.map(({ display }) => display.format(start + open * 60_000) + ' → ' + display.format(time))]);
      }
      open = null;
    }
  }
  const plan = {
    facts: [['Possible starts', slots.length], ['First UTC', slots.length ? clock(slots[0]) : '—'], ['Last UTC', slots.length ? clock(slots.at(-1)) : '—']],
    advice: slots.length ? 'Starts are alternatives at 15-minute intervals. Check each local date before inviting people.' : 'Try a shorter meeting or change the UTC date.'
  };
  if (view === 'slots') return {
    plan, summary:slots.length + ' options for ' + required + ' minutes',
    note:'UTC date ' + date + '. Local offsets show clock changes during the meeting.',
    columns:['UTC date','UTC start','UTC end',...participants.map(p=>p.name)],
    rows:slots.map(i=>[date,clock(i),clock(i+required),...participants.map(({display}) =>
      display.format(start+i*60000) + ' → ' + display.format(start+(i+required)*60000))])
  };
  return {
    plan,
    summary: rows.length ? new Intl.NumberFormat('en', { style: 'unit', unit: 'hour', unitDisplay: 'long' }).format(shared / 60) + ' of shared time across ' + rows.length + ' ' + (rows.length === 1 ? 'window' : 'windows') + '.' : 'No shared window fits that meeting length.',
    note: 'Windows use the selected UTC date. Check both offsets when clocks change. Minutes show elapsed time.',
    columns: ['UTC window', 'Minutes', ...participants.map(person => person.name)], rows
  };
}

export const app = {
  slug: 'zone-window', title: 'Zone Window', theme: 'blue', action: 'Find shared hours',
  description: 'Find meeting windows across time zones using each participant’s local working hours.',
  fields: [
    { id: 'people', label: 'Participants', kind: 'area', rows: 5, help: 'One per line. Enter name, IANA time zone, start, and end.' },
    { id: 'date', label: 'UTC date', kind: 'date' },
    { id: 'duration', label: 'Minimum meeting length', initial: '30', options: [15, 30, 45, 60, 90, 120].map(n => [String(n), n + ' min']) },
    { id:'view', label:'Meeting view', initial:'windows', options:[['windows','Shared windows'],['slots','Exact meeting times']] }
  ],
  sample: { people: 'Detroit,America/Detroit,09:00,17:00\nLondon,Europe/London,08:00,16:00', date: '2026-11-30', duration: '30' },
  solve
};
