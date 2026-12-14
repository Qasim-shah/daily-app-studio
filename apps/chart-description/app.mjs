import { table } from './common.mjs';

const compact = text => text.trim().replace(/\s+/g, ' ');
const ending = text => /[.!?]$/.test(text) ? text : text + '.';

export function solve({ title, horizontal, vertical, insight, context, data }) {
  title = compact(title);
  horizontal = compact(horizontal);
  vertical = compact(vertical);
  insight = compact(insight);
  context = context.trim();
  if (!title || !horizontal || !vertical || !insight) {
    throw new Error('Enter a chart title, both axis descriptions, and the main takeaway.');
  }
  if (title.length > 120 || horizontal.length > 200 || vertical.length > 200 || insight.length > 1000 ||
      context.length > 3000) throw new Error('Shorten the title, axis descriptions, takeaway, or supporting notes.');

  const labels = ['SHORT DESCRIPTION', 'DETAILED DESCRIPTION'];
  const concise = ending(title) + ' ' + ending(insight);
  const detailed = [
    'Horizontal axis: ' + ending(horizontal),
    'Vertical axis: ' + ending(vertical),
    'Main takeaway: ' + ending(insight),
    ...(context ? ['', context] : [])
  ];
  let dataset;
  if (data.trim()) {
    dataset = table(data, 'The chart data');
    if (!dataset.rows.length || dataset.rows.length > 100 || dataset.columns.length > 10) {
      throw new Error('Provide 1 to 100 chart data rows and up to 10 columns.');
    }
    detailed.push('', 'SOURCE DATA', dataset.columns.map(compact).join(' | '),
      ...dataset.rows.map(row => row.map(value => compact(value).replaceAll('|', '¦')).join(' | ')));
  }
  const text = [labels[0], concise, '', labels[1], ...detailed].join('\n') + '\n';
  const count = dataset?.rows.length ?? 0;
  return {
    summary: 'Short and detailed descriptions ready' + (count ? ' · ' + count + ' data rows' : ''),
    preview: text,
    columns: dataset?.columns,
    rows: dataset?.rows,
    artifact: { extension: 'txt', body: text, type: 'text/plain;charset=utf-8' }
  };
}
export const app = {
  slug: 'chart-description', title: 'Chart Description', theme: 'blue', layout: 'wide', action: 'Write descriptions',
  description: 'Compose a short text alternative and a detailed description for a line, bar, or scatter chart.',
  fields: [
    { id: 'title', label: 'Chart title', wide: true },
    { id: 'horizontal', label: 'Horizontal axis', help: 'Describe its categories or range.' },
    { id: 'vertical', label: 'Vertical axis', help: 'Include the measurement units.' },
    { id: 'insight', label: 'Main takeaway', kind: 'area', rows: 3, help: 'State the comparison or trend a reader should notice.' },
    { id: 'context', label: 'Supporting notes (optional)', kind: 'area', rows: 3, help: 'Add definitions, exceptions, or a source credit.' },
    { id: 'data', label: 'Source data (optional)', kind: 'area', rows: 4, file: '.csv',
      help: 'Paste CSV with a heading row, up to 100 data rows and 10 columns.' }
  ],
  sample: { title: 'Library visits by month', horizontal: 'October to December', vertical: 'Visits per month',
    insight: 'Monthly visits rose through the quarter, with the largest increase between November and December.',
    context: 'Includes visits across the two library branches.',
    data: 'Month,Visits\nOctober,820\nNovember,900\nDecember,1050' },
  solve
};
