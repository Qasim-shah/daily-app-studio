function events(text, label) {
  if (!text.trim()) throw new Error('Enter the ' + label.toLowerCase() + ' as iCalendar text.');
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').trim().split('\n');
  if (lines[0].toUpperCase() !== 'BEGIN:VCALENDAR' || lines.at(-1).toUpperCase() !== 'END:VCALENDAR') throw new Error(label + ' needs BEGIN:VCALENDAR and END:VCALENDAR.');
  const stack = [];
  const result = [];
  let event;
  for (const line of lines) {
    if (!line.trim()) continue;
    const boundary = line.match(/^(BEGIN|END):([A-Z0-9-]+)$/i);
    if (boundary) {
      const type = boundary[2].toUpperCase();
      if (boundary[1].toUpperCase() === 'BEGIN') {
        if (event) event.lines.push(line);
        stack.push(type);
        if (type === 'VEVENT' && stack.length === 2) event = { fields: new Map(), lines: [] };
      } else {
        if (stack.pop() !== type) throw new Error(label + ' has unmatched ' + type + ' components.');
        if (type === 'VEVENT' && stack.length === 1 && event) {
          const uid = event.fields.get('UID')?.value;
          const recur = event.fields.get('RECURRENCE-ID');
          const sequenceText = event.fields.get('SEQUENCE')?.value ?? '0';
          const sequence = Number(sequenceText);
          if (!uid || !/^\d+$/.test(sequenceText) || !Number.isSafeInteger(sequence)) throw new Error(label + ' has an event without a valid UID or SEQUENCE.');
          const recurrence = recur ? recur.params + ':' + recur.value : '';
          result.push({
            uid, recurrence, sequence, summary: event.fields.get('SUMMARY')?.value ?? '',
            contents: event.lines.join('\n'), key: JSON.stringify([uid, recurrence])
          });
          event = null;
        } else if (event) event.lines.push(line);
      }
      continue;
    }
    if (!event) continue;
    const prefix = line.match(/^([a-z0-9-]+)(?=[:;])/i);
    if (!prefix) throw new Error(label + ' has an unreadable event property.');
    const name = prefix[1].toUpperCase();
    let separator = prefix[1].length;
    let quoted = false;
    while (separator < line.length) {
      const character = line[separator];
      if (character === '"') quoted = !quoted;
      else if (character === ':' && !quoted) break;
      separator++;
    }
    if (separator === line.length) throw new Error(label + ' has an unreadable event property.');
    if (stack.length === 2 && ['UID', 'RECURRENCE-ID', 'SEQUENCE', 'SUMMARY'].includes(name)) {
      if (event.fields.has(name)) throw new Error(label + ' has a repeated ' + name + ' property.');
      event.fields.set(name, { params: line.slice(prefix[1].length, separator), value: line.slice(separator + 1) });
    }
    if (stack.length > 2 || !['DTSTAMP', 'LAST-MODIFIED'].includes(name)) event.lines.push(line);
  }
  if (stack.length) throw new Error(label + ' has an unclosed component.');
  return result;
}

export function solve({ current, incoming }) {
  const baseline = events(current, 'Current calendar');
  const next = events(incoming, 'Incoming calendar');
  const counts = collection => {
    const map = new Map();
    for (const record of collection) {
      const existing = map.get(record.key);
      map.set(record.key, { record, count: (existing?.count ?? 0) + 1 });
    }
    return map;
  };
  const previous = counts(baseline);
  const proposed = counts(next);
  const rows = next.map(event => {
    const match = previous.get(event.key);
    const old = match?.record;
    let status = 'New event';
    if (proposed.get(event.key).count > 1 || (match?.count ?? 0) > 1) status = 'Duplicate identity · review';
    else if (old && event.sequence > old.sequence) status = 'Newer revision';
    else if (old && event.sequence < old.sequence) status = 'Older revision';
    else if (old) status = old.contents === event.contents ? 'Already present' : 'Same revision · review changes';
    return [event.uid, event.recurrence, event.summary, old?.sequence ?? '', event.sequence, status];
  });
  return {
    summary: next.length + ' incoming ' + (next.length === 1 ? 'event' : 'events') + ' reviewed.',
    note: 'Matching uses UID and the exact RECURRENCE-ID. The output is a review report.',
    columns: ['UID', 'Recurrence ID', 'Summary', 'Current sequence', 'Incoming sequence', 'Assessment'], rows
  };
}

const shell = body => 'BEGIN:VCALENDAR\nVERSION:2.0\n' + body + '\nEND:VCALENDAR';
const cue = (uid, sequence, summary) => 'BEGIN:VEVENT\nUID:' + uid + '\nSEQUENCE:' + sequence + '\nSUMMARY:' + summary + '\nEND:VEVENT';
export const app = {
  slug: 'calendar-uid', title: 'Calendar UID Review', theme: 'green', layout: 'wide', action: 'Review import',
  description: 'Compare iCalendar event identities and revisions before importing an updated file.',
  fields: [
    { id: 'current', label: 'Current calendar', kind: 'area', file: '.ics,.txt' },
    { id: 'incoming', label: 'Incoming calendar', kind: 'area', file: '.ics,.txt' }
  ],
  sample: {
    current: shell(cue('review-demo', 1, 'Planning') + '\n' + cue('lunch-demo', 0, 'Lunch')),
    incoming: shell(cue('review-demo', 2, 'Planning moved') + '\n' + cue('lunch-demo', 0, 'Lunch') + '\n' + cue('sync-demo', 0, 'New sync'))
  },
  solve
};
