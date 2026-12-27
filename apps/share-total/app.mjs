import { columnIndex, table } from './common.mjs';

function weight(value) {
  const trimmed = value.trim();
  if (!/^\d{1,12}(?:\.\d{1,6})?$/.test(trimmed)) return null;
  const [whole, fraction = ''] = trimmed.split('.');
  return BigInt(whole + fraction.padEnd(6,'0'));
}

function formatUnits(value, digits) {
  if (!digits) return String(value);
  const padded = String(value).padStart(digits + 1,'0');
  return padded.slice(0,-digits) + '.' + padded.slice(-digits);
}

export function solve({ values, precision, view = 'shares' }) {
  const data = table(values, 'The share CSV');
  const labelColumn = columnIndex(data.columns,'Category');
  const valueColumn = columnIndex(data.columns,'Value');
  const groupColumn = data.columns.indexOf('Group');
  const digits = Number(precision);
  if (![0,1,2].includes(digits) || !data.rows.length || data.rows.length > 1000) {
    throw new Error('Enter 1 to 1,000 categories and choose 0 to 2 decimal places.');
  }
  const buckets = new Map();
  for (const [index, row] of data.rows.entries()) {
    const label = row[labelColumn].trim();
    const raw = row[valueColumn].trim();
    const units = weight(raw);
    const group = groupColumn < 0 ? 'All' : row[groupColumn].trim();
    if (!group || !label || units === null) throw new Error('Check category and nonnegative value on record ' + (index + 2) + '.');
    if (!buckets.has(group)) buckets.set(group,new Map());
    const entries = buckets.get(group);
    if (entries.has(label)) throw new Error('Category ' + label + ' appears twice in group ' + group + '.');
    entries.set(label,{ raw, units });
  }
  const totalUnits = 100n * 10n ** BigInt(digits);
  const rows = [];
  let adjusted = 0, ties = 0, hidden = 0;
  for (const [group, entries] of buckets) {
    const total = [...entries.values()].reduce((sum, entry) => sum + entry.units,0n);
    if (!total) throw new Error('Group ' + group + ' needs a positive total.');
    const allocations = [...entries.entries()].map(([label,{ raw, units }], index) => {
      const quotient = totalUnits * units;
      const nearest = (2n * quotient + total) / (2n * total);
      return { label, raw, nearest, units, rounded: quotient / total, rem: quotient % total, index };
    });
    const remaining = Number(totalUnits - allocations.reduce((sum, row) => sum + row.rounded,0n));
    const ranked = [...allocations].sort((a,b) => a.rem === b.rem ? a.index - b.index : a.rem > b.rem ? -1 : 1);
    for (const entry of ranked.slice(0,remaining)) entry.rounded++;
    const tied = remaining > 0 && remaining < ranked.length && ranked[remaining - 1].rem === ranked[remaining].rem;
    if (tied) ties++;
    for (const {label, raw, nearest, rounded, units, rem} of allocations) {
      const flags = [];
      if (rounded !== nearest) {
        adjusted++;
        flags.push(rounded > nearest ? 'Raised' : 'Lowered');
      }
      if (units > 0n && rounded === 0n) {
        hidden++;
        flags.push('Positive share shown as zero');
      }
      if (tied && rem === ranked[remaining].rem) flags.push('Tie at cutoff');
      const balanced = formatUnits(rounded, digits);
      if (view === 'audit') rows.push([group, label, raw, formatUnits(nearest, digits), balanced, flags.join(' · ') || 'Unchanged']);
      else rows.push([group, label, raw, balanced]);
    }
  }
  return {
    summary: buckets.size + (buckets.size === 1 ? ' group totals ' : ' groups total ') + formatUnits(totalUnits,digits) + '% each',
    plan: {
      facts: [['Adjusted labels', adjusted], ['Positive shares at zero', hidden], ['Groups with ties', ties]],
      advice: hidden ? 'Some positive categories display as zero. Increase precision if possible or include the raw values.'
        : 'The rounding audit compares ordinary rounding (half up) with labels balanced to exactly 100%.'
    },
    note: 'Rounding units go to the largest fractional shares. Equal remainders follow CSV row order.',
    columns: view === 'audit' ? ['Group','Category','Original value','Half up (%)','Balanced (%)','Finding'] : ['Group','Category','Original value','Display share (%)'],
    rows
  };
}

export const app = {
  slug: 'share-total', title: 'Share Total', theme: 'blue', layout: 'wide', action: 'Balance chart labels',
  description: 'Round category percentages to a fixed precision while keeping every group’s displayed shares at 100%.',
  fields: [
    { id: 'values', label: 'Share values CSV', kind: 'area', rows: 7, file: '.csv',
      help: 'Use Category and Value columns. Add an optional Group column to calculate separate totals.' },
    { id: 'precision', label: 'Decimal places', initial: '1', options: [['0','Whole percentages'],['1','One decimal'],['2','Two decimals']] },
    { id: 'view', label: 'Report', initial: 'shares', options: [['shares','Chart labels'],['audit','Rounding audit']] }
  ],
  sample: { precision: '1', values: 'Group,Category,Value\nMorning,Walk,1\nMorning,Bike,1\nMorning,Bus,1\nEvening,Walk,3\nEvening,Bus,7' },
  solve
};
