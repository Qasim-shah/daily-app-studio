import { csvRows } from './common.mjs';

function keyed(text, key, delimiter, name) {
  const [header, ...rows] = csvRows(text, delimiter);
  if (header.some(cell => !cell.trim()) || new Set(header).size !== header.length) {
    throw new Error(name + ' needs named, unique columns.');
  }
  const keyIndex = header.indexOf(key);
  if (keyIndex < 0) throw new Error(name + ' has no column named ' + key + '.');
  const byKey = new Map();
  rows.forEach((row, index) => {
    const id = row[keyIndex];
    if (row.length !== header.length || !id?.trim()) throw new Error(name + ' record ' + (index + 2) + ' has an invalid shape or blank key.');
    if (byKey.has(id)) throw new Error(name + ' repeats key ' + id + '.');
    byKey.set(id, row);
  });
  return { header, byKey };
}

export function solve({ before, after, key, separator, exclude = '' }) {
  if (!key.trim()) throw new Error('Enter the exact name of the key column.');
  const delimiter = separator === 'tab' ? '\t' : ',';
  const left = keyed(before, key, delimiter, 'Previous file');
  const right = keyed(after, key, delimiter, 'Current file');
  const ignored = new Set(exclude.split(/\r?\n/).map(x=>x.trim()).filter(Boolean));
  for (const name of ignored) {
    if (name===key) throw new Error('The row key cannot be ignored.');
    if (!left.header.includes(name) && !right.header.includes(name)) throw new Error('Unknown column to ignore: '+name);
  }
  const both = left.header.filter(column => column !== key && !ignored.has(column) && right.header.includes(column));
  const positions = both.map(column => [column, left.header.indexOf(column), right.header.indexOf(column)]);
  const rows = [];
  let added = 0, removed = 0, changed = 0;
  for (const [id, oldRow] of left.byKey) {
    const newRow = right.byKey.get(id);
    if (!newRow) {
      removed++;
      rows.push(['Removed row', id, '', '', '']);
      continue;
    }
    let differs = false;
    for (const [column, a, b] of positions) {
      if (oldRow[a] === newRow[b]) continue;
      if (rows.length >= 50_000) throw new Error('This comparison exceeds 50,000 changes. Compare smaller files.');
      rows.push(['Changed cell', id, column, oldRow[a], newRow[b]]);
      differs = true;
    }
    if (differs) changed++;
  }
  for (const id of right.byKey.keys()) {
    if (left.byKey.has(id)) continue;
    added++;
    rows.push(['Added row', id, '', '', '']);
  }
  for (const column of left.header.filter(name => !ignored.has(name) && !right.header.includes(name))) rows.push(['Removed column', '', column, '', '']);
  for (const column of right.header.filter(name => !ignored.has(name) && !left.header.includes(name))) rows.push(['Added column', '', column, '', '']);
  return {
    summary: added + ' added, ' + removed + ' removed, ' + changed + ' changed ' + (changed === 1 ? 'row' : 'rows') + '.',
    note: 'Cells are compared as exact text. Column changes are listed separately. Ignored columns: ' + ignored.size + '.',
    columns: ['Change', 'Row key', 'Column', 'Previous value', 'Current value'], rows
  };
}

export const app = {
  slug: 'row-delta', title: 'Row Delta', theme: 'blue', layout: 'wide', action: 'Compare tables',
  description: 'Compare two CSV or TSV exports by row ID and see exactly which cells changed.',
  fields: [
    { id: 'before', label: 'Previous file', kind: 'area', file: '.csv,.tsv,.txt' },
    { id: 'after', label: 'Current file', kind: 'area', file: '.csv,.tsv,.txt' },
    { id: 'key', label: 'Key column', initial: 'id' },
    { id: 'separator', label: 'Delimiter', initial: 'comma', options: [['comma', 'Comma (CSV)'], ['tab', 'Tab (TSV)']] },
    { id: 'exclude', label:'Ignore columns (optional)', kind:'area', rows:2, help:'One header per line. For example, ignore an automatic update timestamp.' }
  ],
  sample: { before: 'id,part,stock\n001,Washer,12\n002,Seal,9', after: 'stock,id,part\n4,003,Nut\n7,001,Washer', key: 'id', separator: 'comma', exclude: '' },
  solve
};
