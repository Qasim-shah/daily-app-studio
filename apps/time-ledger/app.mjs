import { csvRows } from './common.mjs';

function clock(text, allowMidnight) {
  if (text === '24:00' && allowMidnight) return 1440;
  const parts = text.match(/^([01]\d|2[0-3]):([0-5]\d)$/);
  if (!parts) throw new Error('Use 24-hour times such as 09:30.');
  return Number(parts[1]) * 60 + Number(parts[2]);
}
const at = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');

export function solve({ entries, shiftStart, shiftEnd }) {
  const start = clock(shiftStart, false);
  const end = clock(shiftEnd, true);
  if (start >= end) throw new Error('Enter a shift on one day, with the end after the start.');
  const intervals = csvRows(entries);
  if (intervals.length > 1000) throw new Error('Use up to 1,000 entries.');
  const rows = [];
  const sorted = intervals.map(([from, to, label, ...remaining], index) => {
    if (!label?.trim() || remaining.length) throw new Error('Line ' + (index + 1) + ' needs a start, end, and label.');
    const a = clock(from.trim(), false);
    const b = clock(to.trim(), true);
    if (a >= b) throw new Error('Line ' + (index + 1) + ' must end after it starts.');
    return { a, b, label: label.trim() };
  }).sort((left, right) => left.a - right.a || left.b - right.b);
  let covered = 0, overlap = 0, gap = 0;
  const add = (finding, a, b, label = '') => rows.push([finding, at(a), at(b), b - a, label]);
  let cursor = start;
  for (const { a, b, label } of sorted) {
    if (a < start) add('Outside shift', a, Math.min(b, start), label);
    if (b > end) add('Outside shift', Math.max(a, end), b, label);
    const first = Math.max(a, start);
    const last = Math.min(b, end);
    if (first >= last) continue;
    if (first > cursor) {
      gap += first - cursor;
      add('Gap', cursor, first);
    }
    if (first < cursor) {
      const overlapEnd = Math.min(last, cursor);
      overlap += overlapEnd - first;
      add('Overlapping entry', first, overlapEnd, label);
    }
    covered += Math.max(0, last - Math.max(first, cursor));
    cursor = Math.max(cursor, last);
  }
  if (cursor < end) {
    gap += end - cursor;
    add('Gap', cursor, end);
  }
  return {
    summary: covered + ' covered minutes, ' + gap + ' gap minutes, ' + overlap + ' overlapping entry minutes.',
    note: 'Covered minutes count each minute in the shift once. Overlapping entry minutes count repeated time separately.',
    columns: ['Finding', 'Start', 'End', 'Minutes', 'Entry'], rows
  };
}
export const app = {
  slug: 'time-ledger', title: 'Time Ledger', theme: 'blue', action: 'Audit time log',
  description: 'Find missing time and double-counted entries in a single day’s activity log.',
  fields: [
    { id: 'entries', label: 'Time entries', kind: 'area', file: '.csv,.txt', help: 'One start, end, and label per line. Use 24-hour times.' },
    { id: 'shiftStart', label: 'Shift starts', kind: 'time', initial: '09:00' },
    { id: 'shiftEnd', label: 'Shift ends', initial: '17:00', help: 'Use 24:00 for midnight at the end of the day.' }
  ],
  sample: { entries: '09:00,10:00,Support\n09:45,10:30,Planning\n11:00,12:00,Review', shiftStart: '09:00', shiftEnd: '12:00' },
  solve
};
