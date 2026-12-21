import { columnIndex, table } from './common.mjs';

function timestamp(input) {
  const value = input.trim();
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) return NaN;
  const day = value.slice(0, 10);
  const midnight = Date.parse(day + 'T00:00:00Z');
  if (!Number.isFinite(midnight) || new Date(midnight).toISOString().slice(0, 10) !== day) return NaN;
  const instant = Date.parse(value);
  const utcYear = new Date(instant).getUTCFullYear();
  return utcYear >= 1 && utcYear <= 9999 ? instant : NaN;
}
const stamp = time => new Date(time).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

export function solve({ source, from, to }) {
  const start = timestamp(from), end = timestamp(to);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) {
    throw new Error('Enter an ordered export range using ISO timestamps with explicit offsets.');
  }
  const incoming = table(source, 'The busy intervals CSV');
  const startColumn = columnIndex(incoming.columns, 'Start');
  const endColumn = columnIndex(incoming.columns, 'End');
  const periods = [];
  for (const [index, row] of incoming.rows.entries()) {
    const left = timestamp(row[startColumn]), right = timestamp(row[endColumn]);
    if (!Number.isFinite(left) || !Number.isFinite(right) || left >= right) throw new Error('Check Start and End on record ' + (index + 2) + '.');
    const clippedStart = Math.max(left, start);
    const clippedEnd = Math.min(right, end);
    if (clippedStart < clippedEnd) periods.push([clippedStart, clippedEnd]);
  }
  periods.sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const period of periods) {
    const prior = merged.at(-1);
    if (!prior || prior[1] < period[0]) merged.push(period);
    else prior[1] = Math.max(prior[1], period[1]);
  }
  const minutes = merged.reduce((sum, [a, b]) => sum + (b - a) / 60000, 0);
  const body = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//App Studio//Busy Calendar Export//EN',
    'BEGIN:VFREEBUSY', 'UID:' + crypto.randomUUID() + '@app-studio.invalid', 'DTSTAMP:' + stamp(Date.now()),
    'DTSTART:' + stamp(start), 'DTEND:' + stamp(end),
    ...merged.map(([a, b]) => 'FREEBUSY:' + stamp(a) + '/' + stamp(b)),
    'END:VFREEBUSY', 'END:VCALENDAR', ''
  ].join('\r\n');
  return {
    summary: merged.length + (merged.length === 1 ? ' merged block · ' : ' merged blocks · ') + Number(minutes.toFixed(2)) + ' busy minutes',
    note: 'The calendar file contains only merged busy periods in UTC and the export window.',
    columns: ['Start (UTC)', 'End (UTC)', 'Busy minutes'],
    rows: merged.map(([a, b]) => [new Date(a).toISOString(), new Date(b).toISOString(), Number(((b - a) / 60000).toFixed(2))]),
    artifact: { extension: 'ics', body, type: 'text/calendar;charset=utf-8' }
  };
}

export const app = {
  slug: 'busy-calendar-export', title: 'Busy Calendar Export', theme: 'plum', layout: 'wide', action: 'Export busy times',
  description: 'Merge overlapping busy intervals and export a calendar file for sharing availability.',
  fields: [
    { id: 'source', label: 'Busy intervals CSV', kind: 'area', rows: 7, file: '.csv', help: 'Use Start and End columns with ISO timestamps that include seconds and an offset.' },
    { id: 'from', label: 'Export range start' }, { id: 'to', label: 'Export range end' }
  ],
  sample: { from: '2026-12-21T09:00:00-05:00', to: '2026-12-21T17:00:00-05:00',
    source: 'Start,End\n2026-12-21T08:45:00-05:00,2026-12-21T09:30:00-05:00\n2026-12-21T09:15:00-05:00,2026-12-21T10:00:00-05:00\n2026-12-21T14:00:00-05:00,2026-12-21T14:30:00-05:00' },
  solve
};
