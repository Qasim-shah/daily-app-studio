import { table, columnIndex, escapeHtml } from './common.mjs';

export function solve({ title, plan, held }) {
  const name = title.trim() || 'Seat row plan';
  if (name.length > 100) throw new Error('Use a plan title up to 100 characters.');
  const source = table(plan, 'The row plan');
  const fields = ['Row', 'Blocks', 'First', 'Step', 'Direction'].map(field => columnIndex(source.columns, field));
  if (!source.rows.length || source.rows.length > 60) throw new Error('Provide 1 to 60 seat rows.');
  const unavailable = new Set(held.split(/[\n,]/).map(value => value.trim()).filter(Boolean));
  const reserved = new Set(unavailable);
  const seen = new Set();
  let seats = 0;
  let available = 0;
  const diagram = [];
  const rows = source.rows.map((data, index) => {
    const [name, blocks, first, step, direction] = fields.map(field => data[field].trim());
    if (!/^[A-Za-z0-9]{1,8}$/.test(name) || seen.has(name)) throw new Error('Provide a unique row code on record ' + (index + 2) + '.');
    if (!/^\d+(?:\+\d+){0,7}$/.test(blocks) || !/^\d{1,3}$/.test(first) || +first < 1 ||
        !['1', '2'].includes(step) || !['LTR', 'RTL'].includes(direction)) {
      throw new Error('Check block counts, first seat, step, and direction on row ' + name + '.');
    }
    seen.add(name);
    const sizes = blocks.split('+').map(Number);
    const count = sizes.reduce((sum, size) => sum + size, 0);
    if (sizes.some(size => size < 1) || count > 100) throw new Error('Use 1 to 100 seats in row ' + name + '.');
    let position = 0;
    let rowHeld = 0;
    const output = sizes.map(size => Array.from({ length: size }, () => {
      const offset = direction === 'LTR' ? position : count - 1 - position;
      position++;
      const label = name + '-' + (+first + offset * +step);
      const isHeld = unavailable.has(label);
      if (isHeld) {
        rowHeld++;
        reserved.delete(label);
      }
      return isHeld ? '[' + label + ']' : label;
    }));
    const seatLine = output.map(block => block.join(' ')).join('   |   ');
    diagram.push(name + '  ' + seatLine);
    seats += count;
    available += count - rowHeld;
    return [name, count, count - rowHeld, rowHeld, seatLine];
  });
  if (reserved.size) throw new Error('The held seat list contains unknown IDs such as ' + [...reserved][0] + '.');

  const heading = escapeHtml(name);
  const detached = '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + heading + '</title><style>body{font:1rem/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:70rem;color:#182a39}' +
    'table{border-collapse:collapse;width:100%}caption{text-align:left;margin-bottom:1rem}th,td{border:1px solid #9aabb9;padding:.35rem .5rem;text-align:left;overflow-wrap:anywhere}' +
    'thead{background:#edf2f8}@media print{tr{break-inside:avoid}}</style><h1>' + heading + '</h1>' +
    '<table><caption>' + seats + ' seats, ' + available + ' available. Vertical bars mark aisles. Brackets mark held seats.</caption>' +
    '<thead><tr><th scope="col">Row</th><th scope="col">Available</th><th scope="col">Held</th><th scope="col">Seats left to right</th></tr></thead><tbody>' +
    rows.map(([row,, free, heldCount, line]) => '<tr><th scope="row">' + row + '</th><td>' + free + '</td><td>' + heldCount +
      '</td><td>' + line + '</td></tr>').join('') + '</tbody></table></html>\n';
  return {
    summary: seats + ' seats · ' + available + ' available · ' + (seats - available) + ' held',
    note: 'Read seats from left to right. Vertical bars mark aisles. Brackets mark held seats.',
    preview: diagram.join('\n'),
    columns: ['Row', 'Total', 'Available', 'Held', 'Seats left to right'],
    rows,
    artifact: { extension: 'html', body: detached, type: 'text/html;charset=utf-8' }
  };
}

export const app = {
  slug: 'seat-row-plan', title: 'Seat Row Plan', theme: 'earth', layout: 'wide', action: 'Plan seat rows',
  description: 'Lay out numbered seats with aisles, numbering direction, and holds, then export a printable plan for event staff.',
  fields: [
    { id: 'title', label: 'Plan title (optional)', wide: true },
    { id: 'plan', label: 'Row layout CSV', kind: 'area', rows: 5, file: '.csv',
      help: 'Use Row, Blocks, First, Step, Direction. A 4+4 block pattern puts an aisle between two groups of four. Choose LTR or RTL.' },
    { id: 'held', label: 'Held seat IDs (optional)', kind: 'area', rows: 4,
      help: 'Enter seat IDs such as A-3, separated by commas or lines.' }
  ],
  sample: { title: 'Opening night', plan: 'Row,Blocks,First,Step,Direction\nA,4+4,1,1,LTR\nB,3+3,2,2,RTL', held: 'A-3,B-12' },
  solve
};
