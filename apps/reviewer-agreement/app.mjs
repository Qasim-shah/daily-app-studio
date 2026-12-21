import { columnIndex, csv, table } from './common.mjs';

export function solve({ source, display }) {
  const input = table(source, 'The review CSV');
  const fields = ['Item', 'ReviewerA', 'ReviewerB'].map(name => columnIndex(input.columns, name));
  if (!input.rows.length) throw new Error('Enter at least one reviewed item.');
  const seen = new Set(), aCounts = new Map(), bCounts = new Map();
  let paired = 0, agree = 0, missing = 0;
  const rows = [];
  for (const [index, row] of input.rows.entries()) {
    const [item, a, b] = fields.map(column => row[column].trim());
    if (!item || seen.has(item)) throw new Error('Use a unique item ID on record ' + (index + 2) + '.');
    seen.add(item);
    if (!a || !b) {
      missing++;
      rows.push([item, a, b, 'Review missing']);
      continue;
    }
    paired++;
    aCounts.set(a, (aCounts.get(a) ?? 0) + 1);
    bCounts.set(b, (bCounts.get(b) ?? 0) + 1);
    if (a === b) {
      agree++;
      if (display === 'all') rows.push([item, a, b, 'Agreed']);
    } else rows.push([item, a, b, 'Disagreement']);
  }
  let expected = 0;
  for (const [label, count] of aCounts) expected += count * (bCounts.get(label) ?? 0);
  const denominator = paired * paired - expected;
  const kappa = denominator ? ((agree * paired - expected) / denominator).toFixed(3) : 'undefined';
  const percent = paired ? (100 * agree / paired).toFixed(1) + '% agreement' : 'No complete pairs';
  const columns = ['Item', 'Reviewer A', 'Reviewer B', 'Finding'];
  return {
    summary: percent + ' · κ ' + kappa + ' · ' + missing + ' incomplete',
    note: 'Cohen’s κ estimates agreement beyond the reviewers’ category frequencies. Only complete pairs enter the calculation.',
    columns, rows, artifact: { extension: 'csv', body: csv([columns, ...rows]), type: 'text/csv;charset=utf-8' }
  };
}

export const app = {
  slug: 'reviewer-agreement', title: 'Reviewer Agreement', theme: 'blue', layout: 'wide', action: 'Compare reviewer labels',
  description: 'Measure agreement between two reviewers and create a worklist for disagreements and unfinished reviews.',
  fields: [
    { id: 'source', label: 'Reviewer labels CSV', kind: 'area', rows: 8, file: '.csv', help: 'Use Item, ReviewerA, and ReviewerB columns with one row per item.' },
    { id: 'display', label: 'Rows to show', initial: 'issues', options: [['issues','Disagreements and missing reviews'],['all','All items']] }
  ],
  sample: { source: 'Item,ReviewerA,ReviewerB\nQ1,Keep,Keep\nQ2,Keep,Keep\nQ3,Revise,Keep\nQ4,Revise,Revise\nQ5,Revise,', display: 'issues' },
  solve
};
