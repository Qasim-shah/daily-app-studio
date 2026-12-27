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
  const compatibility = new Map();
  const recordsByValue = new Map();
  const details = [];
  let changed = 0;
  let blank = 0;
  for (const [index, row] of input.rows.entries()) {
    const raw = row[column];
    if (!raw.trim()) {
      blank++;
      details.push([index + 2, raw, '', '']);
      continue;
    }
    if (raw.length > 200) throw new Error('Use identifiers up to 200 characters. Check record ' + (index + 2) + '.');
    const canonical = raw.normalize('NFC');
    const folded = raw.normalize('NFKC');
    if (!compatibility.has(folded)) compatibility.set(folded, new Set());
    compatibility.get(folded).add(canonical);
    recordsByValue.set(raw, (recordsByValue.get(raw) || 0) + 1);
    details.push([index + 2, raw, canonical, folded]);
    const normalized = form === 'NFC' ? canonical : folded;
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
    if (show === 'compare') continue;
    for (const [raw, records] of variants) {
      if (!collides && raw === normalized && show !== 'all') continue;
      rows.push([raw, codePoints(raw), normalized, records.join(', '),
        collides ? 'Same normalized key' : raw === normalized ? 'Unchanged' : 'Normalizes differently']);
    }
  }
  const extra = [...compatibility.values()].filter(values => values.size > 1).length;
  const repeats = input.rows.length - blank - recordsByValue.size;
  const plan = {
    facts: [['Exact repeats', repeats], ['Blank keys', blank], ['Extra NFKC merges', extra]],
    gauge: [changed + ' of ' + (input.rows.length - blank) + ' nonblank keys change under ' + form,
      changed, input.rows.length - blank || 1],
    advice: extra ? 'NFKC merges keys that NFC keeps distinct. Compare both forms by record before choosing a normalization.'
      : blank || repeats ? 'Check blank or repeated keys before importing. Exact repeats count occurrences after the first.'
      : 'No additional keys merge when switching from NFC to NFKC. Case and outer spaces are preserved.'
  };
  if (show === 'compare') {
    const columns = ['CSV record', 'Original', 'NFC', 'NFKC', 'Finding'];
    const comparison = details.map(([record, raw, canonical, folded]) => {
      const flags = [];
      if (!raw.trim()) flags.push('Blank key');
      else {
        if (recordsByValue.get(raw) > 1) flags.push('Exact repeat group');
        if (compatibility.get(folded).size > 1) flags.push('NFKC merges NFC keys');
        if (raw !== canonical) flags.push('NFC changes text');
        if (canonical !== folded) flags.push('Compatibility change');
        if (groups.get(form === 'NFC' ? canonical : folded).size > 1) flags.push(form + ' collision');
      }
      return [record, raw, canonical, folded, flags.join(' · ') || 'Unchanged'];
    });
    return {
      summary: input.rows.length + ' records · ' + collisions + (collisions === 1 ? ' collision group under ' : ' collision groups under ') + form,
      plan, note: 'Record 1 is the header. Blank keys are excluded from groups. The selected normalization controls collision flags.',
      columns, rows: comparison,
      artifact: { extension: 'csv', body: csv([columns, ...comparison]), type: 'text/csv;charset=utf-8' }
    };
  }
  const columns = ['Original identifier','Original code points',form + ' identifier','CSV records','Finding'];
  return {
    plan, summary: collisions + (collisions === 1 ? ' collision group · ' : ' collision groups · ') + changed +
      (changed === 1 ? ' row changes' : ' rows change') + ' under ' + form,
    note: blank + ' blank identifiers skipped. Use the record comparison to locate blanks and exact repeats.',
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
    { id: 'show', label: 'Rows to show', initial: 'findings', options: [['findings','Changes and collisions'],['all','All nonblank keys'],['compare','Compare by record']] }
  ],
  sample: { source: 'Name,Team\nCafé,North\nCafe\u0301,South\nCafé,West\nMálaga,South\nＭálaga,North', key: 'Name',
    mode: 'NFC', show: 'findings' },
  solve
};
