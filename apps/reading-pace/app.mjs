const day = 86_400_000;
const iso = n => new Date(n).toISOString().slice(0, 10);

function date(text) {
  const value = Date.parse(text + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(text) || !Number.isFinite(value) || iso(value) !== text) throw new Error('Enter a valid start date and finish date.');
  return value;
}

export function solve({ total, completed, start, finish, cadence, limit }) {
  const pages = Number(total);
  const read = Number(completed);
  const cap = Number(limit);
  if (![pages, read, cap].every(Number.isInteger) || pages < 1 || pages > 100000 || read < 0 || read > pages || cap < 0) throw new Error('Enter whole page counts between 0 and the total book length.');
  const first = date(start), last = date(finish);
  if (first > last || last - first >= 366 * day) throw new Error('Choose a finish date on or after the start, within one year.');
  if (read === pages) return { summary: 'The book is already complete.' };
  if (!['daily', 'weekdays', 'weekends'].includes(cadence)) throw new Error('Choose reading days.');
  const days = [];
  for (let value = first; value <= last; value += day) {
    const weekend = [0, 6].includes(new Date(value).getUTCDay());
    if (cadence === 'daily' || (cadence === 'weekends') === weekend) days.push(value);
  }
  if (!days.length) throw new Error('No reading days fall in that date range.');
  const remaining = pages - read;
  const active = days.slice(0, remaining);
  let page = read + 1;
  const rows = active.map((value, index) => {
    const count = Math.floor(remaining / active.length) + Number(index < remaining % active.length);
    const end = page + count - 1;
    const row = [iso(value), page + '–' + end, count, cap && count > cap ? 'Above daily limit' : ''];
    page = end + 1;
    return row;
  });
  const flagged = rows.filter(row => row[3]).length;
  return {
    summary: remaining + ' pages across ' + rows.length + ' reading ' + (rows.length === 1 ? 'day' : 'days') + '.',
    note: flagged ? flagged + ' days exceed your page limit. Extend the date range or add reading days to spread the load.' : 'The plan starts at the next unread page.',
    columns: ['Date', 'Pages', 'Page count', 'Assessment'], rows
  };
}
export const app = {
  slug: 'reading-pace', title: 'Reading Pace', theme: 'earth', action: 'Make reading plan',
  description: 'Turn a book deadline and your remaining pages into a day-by-day reading plan.',
  fields: [
    { id: 'total', label: 'Total pages', kind: 'number' },
    { id: 'completed', label: 'Pages completed', kind: 'number', initial: '0' },
    { id: 'start', label: 'Start date', kind: 'date' },
    { id: 'finish', label: 'Finish by', kind: 'date' },
    { id: 'cadence', label: 'Reading days', initial: 'daily', options: [['daily', 'Every day'], ['weekdays', 'Weekdays'], ['weekends', 'Weekends']] },
    { id: 'limit', label: 'Daily page limit', kind: 'number', help: 'Optional' }
  ],
  sample: { total: '200', completed: '80', start: '2026-12-07', finish: '2026-12-13', cadence: 'weekdays', limit: '25' },
  solve
};
