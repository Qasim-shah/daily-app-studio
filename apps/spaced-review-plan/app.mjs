import { columnIndex, table } from './common.mjs';

const day = 86400000;
const iso = time => new Date(time).toISOString().slice(0, 10);
function date(value) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return NaN;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && iso(time) === value ? time : NaN;
}

export function solve({ topics, gaps, deadline, capacity, weekends, view = 'sessions' }) {
  if (!['sessions', 'daily'].includes(view) || !['all', 'weekdays'].includes(weekends)) throw new Error('Choose available days and a schedule view.');
  const limit = Number(capacity);
  const end = date(deadline);
  const offsets = gaps.split(',').map(value => value.trim());
  if (!Number.isFinite(end) || !Number.isInteger(limit) || limit < 5 || limit > 600 ||
      offsets.length > 8 || offsets.some(value => !/^[1-9]\d{0,2}$/.test(value) || Number(value) > 365)) {
    throw new Error('Choose a deadline, 5 to 600 daily minutes, and up to eight review offsets from 1 to 365 days.');
  }
  const days = [0, ...offsets.map(Number)];
  if (days.some((offset, index) => index && offset <= days[index - 1])) {
    throw new Error('Enter review offsets in increasing order.');
  }
  const input = table(topics, 'The topics CSV');
  const fields = ['Topic', 'Start', 'Minutes'].map(name => columnIndex(input.columns, name));
  if (!input.rows.length || input.rows.length > 60) throw new Error('Enter 1 to 60 topics.');
  const seen = new Set();
  const queue = input.rows.map((row, index) => {
    const [name, first, minutes] = fields.map(column => row[column].trim());
    const start = date(first);
    const time = Number(minutes);
    if (!name || seen.has(name) || !Number.isFinite(start) || start > end || (end - start) / day > 366 ||
        !Number.isInteger(time) || time < 1 || time > limit) {
      throw new Error('Check the unique topic, start and session length on record ' + (index + 2) + '.');
    }
    seen.add(name);
    return { name, start, due: start, time, round: 0, index };
  });
  const used = new Map(), scheduled = [], pending = [];
  while (queue.length) {
    queue.sort((a, b) => a.due - b.due || a.round - b.round || a.index - b.index);
    const task = queue.shift();
    let slot = task.due;
    for (; slot <= end; slot += day) {
      const weekday = new Date(slot).getUTCDay();
      if ((weekends === 'all' || (weekday > 0 && weekday < 6)) && (used.get(slot) ?? 0) + task.time <= limit) break;
    }
    if (slot > end) {
      for (let i = task.round; i < days.length; i++) pending.push(['—', task.name, i + 1, task.time, 'No slot before deadline']);
      continue;
    }
    const base = task.round === 0 ? slot : task.start;
    scheduled.push([iso(slot), task.name, task.round + 1, task.time, slot === task.due ? 'Scheduled' : 'Moved to next opening']);
    used.set(slot, (used.get(slot) ?? 0) + task.time);
    const next = task.round + 1;
    if (next < days.length) {
      queue.push({ ...task, start: base, round: next, due: Math.max(slot + day, base + days[next] * day) });
    }
  }
  scheduled.sort((a, b) => a[0].localeCompare(b[0]));
  const agenda = new Map();
  for (const [date, name, round, minutes] of scheduled) {
    if (!agenda.has(date)) agenda.set(date, { tasks: [], total: 0 });
    const entry = agenda.get(date);
    entry.tasks.push(name + ' (#' + round + ', ' + minutes + ' min)');
    entry.total += minutes;
  }
  const daily = Array.from(agenda, ([date, entry]) =>
    [date, entry.tasks.join(' · '), entry.total, limit - entry.total, entry.total === limit ? 'Full' : 'Open time']);
  const peak = Math.max(0, ...used.values());
  const busiest = daily.find(row => row[2] === peak);
  const total = scheduled.reduce((sum, row) => sum + row[3], 0);
  const facts = [['Study days', agenda.size], ['Scheduled time', total + ' min'], ['Peak day', peak + ' min']];
  const advice = (busiest ? 'Peak workload starts on ' + busiest[0] + ' (' + busiest[3] + ' min free). ' : '') +
    (pending.length ? 'Extend the deadline or add study time for the unplaced sessions.' : 'Every session fits before or on your deadline.');
  const grouped = view === 'daily';
  return {
    summary: scheduled.length + ' sessions scheduled · ' + pending.length + ' without a slot',
    plan: { facts, advice, gauge: ['Sessions placed · ' + scheduled.length + ' of ' + (scheduled.length + pending.length), scheduled.length, scheduled.length + pending.length] },
    note: 'Review offsets count from the first scheduled session. Sessions move forward for the daily limit and selected study days.',
    columns: grouped ? ['Date', 'Study agenda', 'Minutes', 'Minutes free', 'Status'] : ['Date', 'Topic', 'Session', 'Minutes', 'Status'],
    rows: grouped ? [...daily, ...pending.map(([date, name, round, minutes, status]) =>
      [date, name + ' (#' + round + ')', minutes, '—', status])] : [...scheduled, ...pending]
  };
}

export const app = {
  slug: 'spaced-review-plan', title: 'Spaced Review Plan', theme: 'green', layout: 'wide', action: 'Schedule reviews',
  description: 'Schedule repeated study sessions for several topics with a deadline, day-of-week rule, and daily time budget.',
  fields: [
    { id: 'topics', label: 'Study topics CSV', kind: 'area', rows: 7, file: '.csv', help: 'Use Topic, Start, and Minutes. Start is the earliest date in YYYY-MM-DD form.' },
    { id: 'gaps', label: 'Review offsets in days', initial: '1,3,7', help: 'Offsets count from each topic’s first scheduled session.' },
    { id: 'deadline', label: 'Last study date', kind: 'date' },
    { id: 'capacity', label: 'Daily minutes available', kind: 'number', initial: '30' },
    { id: 'weekends', label: 'Available days', initial: 'weekdays', options: [['weekdays', 'Weekdays'], ['all', 'Every day']] },
    { id: 'view', label: 'Schedule view', initial: 'sessions', options: [['sessions', 'Individual sessions'], ['daily', 'Daily agenda with free time']] }
  ],
  sample: { topics: 'Topic,Start,Minutes\nPercentages,2026-12-21,15\nRatios,2026-12-21,15', gaps: '1,3', deadline: '2026-12-24', capacity: '30', weekends: 'weekdays', view: 'daily' },
  solve
};
