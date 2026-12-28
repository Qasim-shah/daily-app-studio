import { csvRows } from './common.mjs';
const day = 86_400_000;
const iso = stamp => new Date(stamp).toISOString().slice(0, 10);
function parse(text) {
  const date = Date.parse(text + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(text) || !Number.isFinite(date) || iso(date) !== text) throw new Error('Enter dates in YYYY-MM-DD format.');
  return date;
}

export function solve({ tasks, deadline, holidays, view }) {
  const end = parse(deadline);
  const closed = new Set(holidays.split(/[\n,]+/).map(s => s.trim()).filter(Boolean).map(parse));
  const workday = stamp => ![0, 6].includes(new Date(stamp).getUTCDay()) && !closed.has(stamp);
  function countBack(time, steps) {
    while (steps > 0) {
      time -= day;
      if (workday(time)) steps--;
    }
    return time;
  }
  const latest = workday(end) ? end : countBack(end, 1);
  const lines = csvRows(tasks);
  if (lines.length > 60) throw new Error('Use up to 60 tasks.');
  const map = new Map();
  for (const [name, duration, predecessors = '', ...extra] of lines) {
    const id = name.trim();
    const count = Number(duration);
    if (!id || id.includes('|') || extra.length || map.has(id) || !Number.isInteger(count) || count < 1 || count > 365) throw new Error('Each task needs a unique name and 1 to 365 workdays.');
    const needs = [...new Set(predecessors.split('|').map(s => s.trim()).filter(Boolean))];
    map.set(id, { id, count, needs, successors: [], start: null, finish: null });
  }
  for (const item of map.values()) {
    for (const name of item.needs) {
      if (!map.has(name)) throw new Error(item.id + ' relies on an unknown task: ' + name + '.');
      map.get(name).successors.push(item);
    }
  }
  const running = new Set();
  function assign(task) {
    if (task.start !== null) return;
    if (running.has(task.id)) throw new Error('A dependency cycle includes ' + task.id + '.');
    running.add(task.id);
    for (const next of task.successors) assign(next);
    task.finish = task.successors.length ? countBack(Math.min(...task.successors.map(next => next.start)), 1) : latest;
    task.start = countBack(task.finish, task.count - 1);
    running.delete(task.id);
  }
  for (const item of map.values()) assign(item);
  const sorted = [...map.values()].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const origin = sorted[0].start;
  if (origin < Date.parse('0001-01-01T00:00:00Z')) throw new Error('The plan starts before year 1. Choose a later deadline.');
  const calendar = [];
  const offsets = new Map();
  for (let t = origin; t <= latest; t += day) {
    if (workday(t)) {
      offsets.set(t, calendar.length);
      calendar.push(t);
    }
  }
  // Latest start order is topological because task durations are positive.
  const floats = sorted.map(task => {
    task.early = Math.max(0, ...task.needs.map(id => {
      const parent = map.get(id);
      return parent.early + parent.count;
    }));
    const slack = offsets.get(task.start) - task.early;
    return [task.id, iso(calendar[task.early]), iso(task.start), slack, slack ? 'Flexible' : 'Critical'];
  });
  const tight = floats.filter(row => row[3] === 0);
  const shift = latest === end ? '' :
    'The deadline ' + deadline + ' is ' + (closed.has(end)?'excluded':'on a weekend') +
    '. Finish by ' + iso(latest) + ', the last available workday. ';
  const plan = {
    facts: [['Start by', iso(origin)], ['Workdays', calendar.length], ['Critical tasks', tight.length], ['Finish by',iso(latest)]],
    advice: shift + 'Protect ' + tight[0][0] + ' first. Critical tasks have no spare workdays. Slack on dependent tasks can overlap.'
  };
  if (view === 'float') return {
    plan, summary: tight.length + ' of ' + sorted.length + ' tasks have zero slack.',
    note: 'Earliest dates assume the project begins on ' + iso(origin) + ' and independent work can run in parallel.',
    columns: ['Task', 'Earliest start', 'Latest start', 'Slack (workdays)', 'Timing'], rows: floats
  };
  return {
    plan,
    summary: sorted.length + ' tasks scheduled backward from ' + iso(latest) + '.',
    note: 'Dates use Monday through Friday and your exclusions. Independent work can run in parallel.',
    columns: ['Task', 'Latest start', 'Latest finish', 'Workdays', 'Prerequisites'],
    rows: sorted.map(task => [task.id, iso(task.start), iso(task.finish), task.count, task.needs.join(', ')])
  };
}
export const app = {
  slug: 'deadline-track', title: 'Deadline Track', theme: 'ink', action: 'Calculate latest starts',
  description: 'Work backward from a delivery deadline to find when each task has to start.',
  fields: [
    { id: 'tasks', label: 'Tasks', kind: 'area', help: 'One task name, workdays, and optional prerequisites per line. Separate prerequisites with |.' },
    { id: 'deadline', label: 'Delivery deadline', kind: 'date' },
    { id: 'holidays', label: 'Excluded dates', help: 'Optional. Separate YYYY-MM-DD dates with commas.' },
    { id: 'view', label: 'Schedule view', initial: 'schedule', options: [['schedule','Latest dates'], ['float','Critical tasks and slack']] }
  ],
  sample: { tasks: 'Design,2\nBuild,3,Design\nQA,2,Build', deadline: '2026-12-11', holidays: '2026-12-09' },
  solve
};
