function readId(digits, label) {
  if (!/^\d{1,24}$/.test(digits)) throw new Error(label + ' must have 1 to 24 digits.');
  return BigInt(digits);
}
const cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function solve({ listing, prefix, start, finish, gaps = 'ranges' }) {
  const lines = listing.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length || lines.length > 5000) throw new Error('Enter 1 to 5,000 IDs.');
  if (prefix.length > 50) throw new Error('Use a prefix of at most 50 characters.');
  const counts = new Map();
  for (const [i, id] of lines.entries()) {
    if (!id.startsWith(prefix)) throw new Error('Line ' + (i + 1) + ' does not match the selected prefix.');
    const n = readId(id.slice(prefix.length), 'Line ' + (i + 1));
    counts.set(n, (counts.get(n) ?? 0) + 1);
  }
  const ordered = [...counts.keys()].sort(cmp);
  const low = start ? readId(start, 'First number') : ordered[0];
  const high = finish ? readId(finish, 'Last number') : ordered.at(-1);
  if (low > high) throw new Error('The last number must be at least the first number.');
  const width = Math.max(start.length, finish.length, ...lines.map(id => id.length - prefix.length));
  const format = id => prefix + String(id).padStart(width, '0');
  let missing = 0n;
  let repeats = 0;
  const reports = [];
  let next = low;
  function gap(before) {
    const amount = before - next;
    if (amount <= 0n) return;
    missing += amount;
    if (gaps==='individual') {
      if (missing>5000n) throw new Error('More than 5,000 missing IDs. Choose grouped ranges or narrow the interval.');
      for (let id=next;id<before;id++) reports.push(['Missing ID',format(id),format(id),'1']);
      return;
    }
    reports.push(['Missing range', format(next), format(before - 1n), String(amount)]);
  }
  for (const n of ordered) {
    const times = counts.get(n);
    if (times > 1) {
      repeats++;
      reports.push(['Repeated ID', format(n), format(n), times]);
    }
    if (n < low || n > high) {
      reports.push(['Outside range', format(n), format(n), times]);
      continue;
    }
    gap(n);
    next = n + 1n;
  }
  gap(high + 1n);
  return {
    summary: String(missing) + ' missing, ' + repeats + ' repeated ' + (repeats === 1 ? 'ID' : 'IDs') + '.',
    note: gaps==='individual' ? 'Each missing ID gets its own row. Leading zeros use the widest ID.' : 'Consecutive gaps are grouped. Choose individual IDs to export each missing number.',
    columns: ['Finding', 'From ID', 'Through ID', 'Count'], rows: reports
  };
}

export const app = {
  slug: 'sequence-check', title: 'Sequence Check', theme: 'berry', action: 'Audit ID sequence',
  description: 'Find missing ranges and repeated IDs in a numbered list of records.',
  fields: [
    { id: 'listing', label: 'Record IDs', kind: 'area', file: '.txt', help: 'One ID per line, with a shared prefix if applicable.' },
    { id: 'prefix', label: 'Shared prefix', help: 'Optional. Use the exact characters before the digits.' },
    { id: 'start', label: 'First number', help: 'Optional. Digits only.' },
    { id: 'finish', label: 'Last number', help: 'Optional. Digits only.' },
    { id:'gaps', label:'Missing numbers', initial:'ranges', options:[['ranges','Group consecutive gaps'],['individual','List individual IDs (up to 5,000)']] }
  ],
  sample: { listing: 'P-0001\nP-0002\nP-0002\nP-0005', prefix: 'P-', start: '0001', finish: '0006', gaps: 'ranges' },
  solve
};
