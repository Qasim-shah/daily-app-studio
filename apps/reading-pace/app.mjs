const day = 86_400_000;
const iso = n => new Date(n).toISOString().slice(0, 10);

function date(text) {
  const value = Date.parse(text + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(text) || !Number.isFinite(value) || iso(value) !== text) throw new Error('Enter a valid start date and finish date.');
  return value;
}

export function solve({ total, completed, start, finish, cadence, limit, skip = '', policy = 'deadline' }) {
  const pages = Number(total);
  const read = Number(completed);
  const cap = Number(limit || 0);
  if (![pages, read].every(Number.isInteger) || pages < 1 || pages > 100000 || read < 0 || read > pages) throw new Error('Use 1 to 100,000 pages and a whole number of completed pages up to the book length.');
  if (!Number.isSafeInteger(cap) || cap < 0) throw new Error('Use a whole page limit of zero or more.');
  const first = date(start), last = date(finish);
  if (first > last || last - first >= 366 * day) throw new Error('Choose a finish date on or after the start, within one year.');
  if (read === pages) return { summary: 'The book is already complete.' };
  if (!['daily', 'weekdays', 'weekends'].includes(cadence)) throw new Error('Choose reading days.');
  if (!['deadline', 'extend'].includes(policy)) throw new Error('Choose a scheduling rule.');
  if (policy === 'extend' && !cap) throw new Error('Set a positive daily page limit to extend the plan.');
  const blocked = new Set();
  for (const token of skip.trim().split(/[\s,]+/).filter(Boolean)) {
    try { blocked.add(date(token)); }
    catch { throw new Error('Use real dates in YYYY-MM-DD format for days off.'); }
  }
  const remaining = pages - read;
  const required = cap ? Math.ceil(remaining / cap) : 0;
  const days = [];
  const horizon = Math.min(first + 365 * day, date('9999-12-31'));
  for (let value = first; value <= horizon; value += day) {
    if (value > last && days.length >= required) break;
    const weekend = [0, 6].includes(new Date(value).getUTCDay());
    if (!blocked.has(value) && (cadence === 'daily' || (cadence === 'weekends') === weekend)) days.push(value);
  }
  const available = days.filter(value => value <= last).length;
  const shortage = Math.max(0, required - available);
  const extend = shortage > 0 && policy === 'extend';
  if (extend && required > days.length) throw new Error('The limit needs ' + required + ' reading days. Raise it to fit within the 366-day planning window.');
  if (!available && !extend) throw new Error('No reading days are available. Adjust the dates, days off or reading days.');
  const active = days.slice(0, Math.min(remaining, extend ? required : available));
  let page = read + 1;
  const rows = active.map((value, index) => {
    const count = Math.floor(remaining / active.length) + Number(index < remaining % active.length);
    const end = page + count - 1;
    const row = [iso(value), page + '–' + end, count, value > last ? 'After deadline' : cap && count > cap ? 'Above daily limit' : ''];
    page = end + 1;
    return row;
  });
  const facts = [['Last page on', rows.at(-1)[0]], ['Peak pages/day', rows[0][2]], ['Reading days', rows.length]];
  let advice = 'The plan starts at the next unread page and skips your days off.';
  if (shortage) {
    advice = 'At ' + cap + ' pages per day you need ' + shortage + ' extra reading day' + (shortage === 1 ? '' : 's') + '. ';
    advice += extend ? 'The plan includes those days.' : required <= days.length
      ? 'Choose “Extend to fit” to finish on ' + iso(days[required - 1]) + '.' : 'That exceeds the 366-day planning window.';
    if (available) advice += ' To finish by ' + finish + ', allow ' + Math.ceil(remaining / available) + ' pages per day.';
  } else if (cap) {
    advice = 'This plan fits the limit. At the full daily limit you could finish on ' + iso(days[required - 1]) + '.';
  }
  const capacity = Math.min(remaining, cap ? available * cap : remaining);
  return {
    summary: remaining + ' pages across ' + rows.length + ' reading ' + (rows.length === 1 ? 'day' : 'days') + '.',
    plan: { facts, advice, gauge: cap ? [capacity + ' of ' + remaining + ' pages fit by the deadline', capacity, remaining] : ['Book completed · ' + read + ' of ' + pages + ' pages', read, pages] },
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
    { id: 'limit', label: 'Daily page limit', kind: 'number', help: 'Leave blank or enter 0 for no limit.' },
    { id: 'policy', label: 'If the limit is too low', initial: 'deadline', options: [['deadline', 'Keep deadline'], ['extend', 'Extend to fit']] },
    { id: 'skip', label: 'Days off', wide: true, help: 'Optional. Separate dates with commas, for example 2026-12-08, 2026-12-14.' }
  ],
  sample: { total: '200', completed: '80', start: '2026-12-07', finish: '2026-12-13', cadence: 'weekdays', limit: '25', policy: 'deadline', skip: '2026-12-09' },
  solve
};
