import { csvRows } from './common.mjs';
const day = 86_400_000;
const iso = stamp => new Date(stamp).toISOString().slice(0, 10);
function parse(text) {
  const date = Date.parse(text + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(text) || !Number.isFinite(date) || iso(date) !== text) throw new Error('Enter dates in YYYY-MM-DD format.');
  return date;
}

export function solve({ tasks, deadline, holidays }) {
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
  return {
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
    { id: 'holidays', label: 'Excluded dates', help: 'Optional. Separate YYYY-MM-DD dates with commas.' }
  ],
  sample: { tasks: 'Design,2\nBuild,3,Design\nQA,2,Build', deadline: '2026-12-11', holidays: '2026-12-09' },
  solve
};
