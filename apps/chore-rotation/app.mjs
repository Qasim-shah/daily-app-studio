import { csvRows } from './common.mjs';

export function solve({ members, jobs, weeks }) {
  const people = members.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const count = Number(weeks);
  if (people.length < 2 || people.length > 15 || new Set(people).size !== people.length) throw new Error('Enter 2 to 15 unique names.');
  if (!Number.isInteger(count) || count < 1 || count > 12) throw new Error('Choose 1 to 12 weeks.');
  const tasks = csvRows(jobs);
  if (tasks.length > 30) throw new Error('Use up to 30 chores.');
  const labels = new Set();
  const chores = tasks.map(([name, weight, list = '', ...extra]) => {
    const job = name.trim();
    const points = Number(weight);
    if (!job || labels.has(job) || !Number.isInteger(points) || points < 1 || points > 10 || extra.length) throw new Error('Each chore needs a unique name and 1 to 10 points.');
    labels.add(job);
    const available = list ? [...new Set(list.split('|').map(s => s.trim()).filter(Boolean))] : people;
    if (!available.length || available.some(person => !people.includes(person))) throw new Error(job + ' contains an unknown or empty eligibility list.');
    return { job, points, available };
  }).sort((a, b) => b.points - a.points);
  const totals = new Map(people.map(name => [name, 0]));
  const previous = new Map();
  const rows = [];
  for (let w = 1; w <= count; w++) {
    const week = new Map(people.map(name => [name, 0]));
    const order = [...people.slice((w - 1) % people.length), ...people.slice(0, (w - 1) % people.length)];
    for (const { job, points, available } of chores) {
      const last = previous.get(job);
      const choices = available.slice().sort((a, b) =>
        totals.get(a) - totals.get(b) || Number(a === last) - Number(b === last) || week.get(a) - week.get(b) || order.indexOf(a) - order.indexOf(b));
      const name = choices[0];
      totals.set(name, totals.get(name) + points);
      week.set(name, week.get(name) + points);
      previous.set(job, name);
      rows.push([w, job, name, points]);
    }
  }
  return {
    summary: rows.length + ' assignments over ' + count + ' ' + (count === 1 ? 'week' : 'weeks') + '.',
    note: 'Total points · ' + people.map(name => name + ' ' + totals.get(name)).join(' · '),
    columns: ['Week', 'Chore', 'Assigned to', 'Points'], rows
  };
}

export const app = {
  slug: 'chore-rotation', title: 'Chore Rotation', theme: 'green', action: 'Plan rotation',
  description: 'Create a shared chore schedule that balances workload and respects who can do each task.',
  fields: [
    { id: 'members', label: 'People', kind: 'area', help: 'One name per line.', rows: 3 },
    { id: 'jobs', label: 'Chores', kind: 'area', help: 'One chore, points, and optional eligible names per line. Separate eligible names with |.' },
    { id: 'weeks', label: 'Weeks to plan', kind: 'number', initial: '4' }
  ],
  sample: { members: 'Ana\nDevin\nRio', jobs: 'Kitchen,3\nRecycling,2\nSupply run,1,Ana|Devin', weeks: '3' },
  solve
};
