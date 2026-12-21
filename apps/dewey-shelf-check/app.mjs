import { columnIndex, table } from './common.mjs';

function key(label) {
  const match = label.match(/^(\d{3})(?:\.(\d{1,24}))?(?:\s+([A-Z]{1,8})(\d{1,9})?)?(?:\s+(\d{4}))?(?:\s+c\.?\s*(\d{1,6}))?$/i);
  if (!match) return null;
  const [, whole, fraction = '', author = '', authorNumber = '0', year = '0', copy = '0'] = match;
  return [whole, fraction.padEnd(24, '0'), author.toUpperCase(), authorNumber.padStart(9, '0'), year, copy.padStart(6, '0')];
}

function compare(left, right) {
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) return left[i] < right[i] ? -1 : 1;
  }
  return 0;
}

export function solve({ scans }) {
  const input = table(scans, 'The shelf CSV');
  const callColumn = columnIndex(input.columns, 'CallNumber');
  const itemColumn = input.columns.indexOf('Title');
  if (!input.rows.length || input.rows.length > 1500) throw new Error('Enter 1 to 1,500 shelf items.');
  const entries = input.rows.map((row, index) => {
    const label = row[callColumn].trim();
    return { scan: index + 1, label, title: row[itemColumn] ?? '', key: key(label), finding: 'In sequence' };
  });
  let previous;
  let findings = 0;
  for (const item of entries) {
    if (!item.key) item.finding = 'Call number needs review';
    else if (previous && compare(item.key, previous.key) < 0) item.finding = 'Sorts before previous shelf item';
    if (item.finding !== 'In sequence') findings++;
    if (item.key) previous = item;
  }
  const order = new Map(entries.filter(item => item.key).sort((a, b) => compare(a.key, b.key))
    .map((item, index) => [item.scan, index + 1]));
  return {
    summary: entries.length + (entries.length === 1 ? ' item · ' : ' items · ') + findings + ' to review',
    note: 'The order uses a three-digit class, decimal subdivision, and optional author mark, year, and copy number.',
    columns: ['Scanned position', 'Call number', 'Title', 'Suggested position', 'Finding'],
    rows: entries.map(item => [item.scan, item.label, item.title, order.get(item.scan) ?? '—', item.finding])
  };
}

export const app = {
  slug: 'dewey-shelf-check', title: 'Dewey Shelf Check', theme: 'earth', layout: 'wide', action: 'Check shelf order',
  description: 'Review a shelf scan in Dewey Decimal order and find where a call number sorts before the item next to it.',
  fields: [{ id: 'scans', label: 'Shelf scans CSV', kind: 'area', rows: 9, file: '.csv',
    help: 'Use CallNumber and an optional Title column. Enter items in physical shelf order, such as 641.59 A112 2024 c.2.' }],
  sample: { scans: 'CallNumber,Title\n641.5 A112,Home cooking\n641.59 A212,Regional recipes\n641.51 B11,Kitchen notes\n641.6 A22,Ingredients' },
  solve
};
