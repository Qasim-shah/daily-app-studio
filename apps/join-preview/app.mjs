import { csv, columnIndex, table } from './common.mjs';

function readSide(content, names, side) {
  const dataset = table(content, side + ' CSV');
  const headers = names.split(',').map(name => name.trim()).filter(Boolean);
  if (!headers.length || headers.length > 8 || new Set(headers).size !== headers.length) {
    throw new Error('List 1 to 8 different key column names for the ' + side.toLowerCase() + ' table.');
  }
  const indices = headers.map(header => columnIndex(dataset.columns, header));
  let blanks = 0;
  const counts = new Map();
  for (const row of dataset.rows) {
    const key = indices.map(index => row[index]);
    if (key.some(value => !value.trim())) {
      blanks++;
    } else {
      const id = JSON.stringify(key);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  return { headers, counts, blanks };
}

export function solve({ left, right, leftKeys, rightKeys, expected }) {
  const from = readSide(left, leftKeys, 'Left');
  const to = readSide(right, rightKeys, 'Right');
  if (from.headers.length !== to.headers.length) throw new Error('Use the same number of key columns on both sides.');
  const keys = new Set([...from.counts.keys(), ...to.counts.keys()]);
  let inner = 0, leftOnly = from.blanks, rightOnly = to.blanks, violations = 0;
  const enforceLeft = expected === '11' || expected === '1m';
  const enforceRight = expected === '11' || expected === 'm1';

  const groups = [...keys].map(key => {
    const a = from.counts.get(key) ?? 0;
    const b = to.counts.get(key) ?? 0;
    const pairs = a * b;
    inner += pairs;
    if (!b) leftOnly += a;
    if (!a) rightOnly += b;
    const mismatch = enforceLeft && a > 1 || enforceRight && b > 1;
    if (mismatch) violations++;
    const status = !a ? 'Right only' : !b ? 'Left only' : a > 1 && b > 1 ? 'Many to many' : 'Matched';
    return [JSON.parse(key).map(value => JSON.stringify(value)).join(' + '), a, b, pairs, status, mismatch ? 'Review uniqueness' : 'Expected'];
  }).sort((a, b) => Number(b[5] === 'Review uniqueness') - Number(a[5] === 'Review uniqueness') || b[3] - a[3]);
  if (from.blanks || to.blanks) groups.unshift(['(blank key components)', from.blanks, to.blanks, 0, 'Unmatched', 'Excluded from matching']);
  const columns = ['Key components', 'Left rows', 'Right rows', 'Matched pairs', 'Match type', 'Key check'];
  return {
    summary: inner.toLocaleString('en-US') + ' inner rows · ' + (inner + leftOnly + rightOnly).toLocaleString('en-US') +
      ' full outer rows · ' + violations + (violations === 1 ? ' uniqueness finding' : ' uniqueness findings'),
    note: 'Whole key tuples match exactly. A blank key component leaves that record unmatched.',
    columns,
    rows: groups,
    artifact: { extension: 'csv', body: csv([columns, ...groups]), type: 'text/csv;charset=utf-8' }
  };
}

export const app = {
  slug: 'join-preview', title: 'Join Preview', theme: 'ink', layout: 'wide', action: 'Estimate join results',
  description: 'Estimate a CSV join’s output size and see which duplicate keys or unmatched records need review.',
  fields: [
    { id: 'left', label: 'Left CSV', kind: 'area', rows: 5, file: '.csv' },
    { id: 'right', label: 'Right CSV', kind: 'area', rows: 5, file: '.csv' },
    { id: 'leftKeys', label: 'Left key columns', help: 'List column names in order, separated by commas.' },
    { id: 'rightKeys', label: 'Right key columns' },
    { id: 'expected', label: 'Expected relationship', initial: '11',
      options: [['11','One to one'],['1m','One left to many right'],['m1','Many left to one right'],['mm','Many to many']] }
  ],
  sample: {
    left: 'Sku,Warehouse,Orders\nP10,A,23\nP10,A,7\nP10,B,4\nP12,A,10\n,A,8',
    right: 'Part,Site,Supply\nP10,A,56\nP10,A,20\nP10,B,8\nP20,A,2',
    leftKeys: 'Sku,Warehouse', rightKeys: 'Part,Site', expected: 'm1'
  },
  solve
};
