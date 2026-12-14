import { csv, columnIndex, table } from './common.mjs';

function codePoints(value) {
  return Array.from(value, character => 'U+' + character.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')).join(' ');
}

export function solve({ source, key, mode, show }) {
  const input = table(source, 'The identifier CSV');
  const column = columnIndex(input.columns, key.trim());
  const form = mode === 'NFKC' ? 'NFKC' : 'NFC';
  if (!input.rows.length || input.rows.length > 5000) throw new Error('Enter a CSV with 1 to 5,000 identifier rows.');
  const groups = new Map();
  let changed = 0;
  let blank = 0;
  for (const [index, row] of input.rows.entries()) {
    const raw = row[column];
    if (!raw.trim()) {
      blank++;
      continue;
    }
    if (raw.length > 200) throw new Error('Use identifiers up to 200 characters. Check record ' + (index + 2) + '.');
    const normalized = raw.normalize(form);
    if (raw !== normalized) changed++;
    if (!groups.has(normalized)) groups.set(normalized, new Map());
    const variants = groups.get(normalized);
    if (!variants.has(raw)) variants.set(raw, []);
    variants.get(raw).push(index + 2);
  }
  const rows = [];
  let collisions = 0;
  for (const [normalized, variants] of groups) {
    const collides = variants.size > 1;
    if (collides) collisions++;
    for (const [raw, records] of variants) {
      if (!collides && raw === normalized && show !== 'all') continue;
      rows.push([raw, codePoints(raw), normalized, records.join(', '),
        collides ? 'Same normalized key' : raw === normalized ? 'Unchanged' : 'Normalizes differently']);
    }
  }
  const columns = ['Original identifier','Original code points',form + ' identifier','CSV records','Finding'];
  return {
    summary: collisions + (collisions === 1 ? ' collision group · ' : ' collision groups · ') + changed +
      (changed === 1 ? ' row changes' : ' rows change') + ' under ' + form,
    note: blank + ' blank identifiers skipped. The CSV report preserves the original identifiers and their code points.',
    columns,
    rows,
    artifact: { extension: 'csv', body: csv([columns, ...rows]), type: 'text/csv;charset=utf-8' }
  };
}

export const app = {
  slug: 'unicode-key-check', title: 'Unicode Key Check', theme: 'plum', layout: 'wide', action: 'Check normalization',
  description: 'Find identifiers that collapse to the same key under Unicode normalization before you import a table.',
  fields: [
    { id: 'source', label: 'Identifiers CSV', kind: 'area', rows: 7, file: '.csv' },
    { id: 'key', label: 'Identifier column' },
    { id: 'mode', label: 'Normalization', initial: 'NFC', options: [['NFC','NFC · canonical'],['NFKC','NFKC · compatibility']] },
    { id: 'show', label: 'Rows to show', initial: 'findings', options: [['findings','Changes and collisions'],['all','All keys']] }
  ],
  sample: { source: 'Name,Team\nCafé,North\nCafe\u0301,South\nCafé,West\nMálaga,South\nＭálaga,North', key: 'Name',
    mode: 'NFC', show: 'findings' },
  solve
};
