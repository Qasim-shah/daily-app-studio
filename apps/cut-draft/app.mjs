import { csvRows } from './common.mjs';

function measure(value, description, allowedZero = false) {
  const text = value?.trim();
  const number = Number(text);
  if (!text || !/^\d+(?:\.\d{1,3})?$/.test(text) || !Number.isFinite(number) || number > 100000 || (number === 0 && !allowedZero)) {
    throw new Error('Enter ' + description + ' using up to three decimal places.');
  }
  return Math.round(number * 1000);
}
const show = value => String(value / 1000);

export function solve({ stock, kerf, cuts, unit }) {
  const size = measure(stock, 'a positive stock length');
  const blade = measure(kerf, 'a valid kerf', true);
  if (blade >= size) throw new Error('Kerf must be shorter than the stock.');
  const input = csvRows(cuts);
  const pieces = [];
  for (const [label, length, quantity, ...extra] of input) {
    const part = measure(length, 'a valid length for ' + label);
    const count = Number(quantity);
    if (!label.trim() || !Number.isInteger(count) || count < 1 || count > 200 || extra.length || pieces.length + count > 500) throw new Error('Use a part name and quantities totaling up to 500 pieces.');
    if (part > size || (part < size && part + blade > size)) throw new Error(label + ' cannot fit on the stock with that kerf.');
    for (let n = 0; n < count; n++) pieces.push({ part, label });
  }
  pieces.sort((a, b) => b.part - a.part);
  const boards = [];
  let losses = 0;
  for (const piece of pieces) {
    const waste = available => available === piece.part ? 0 : blade;
    let best = null;
    for (const board of boards) {
      const leftover = board.left - piece.part - waste(board.left);
      if (leftover < 0 || (best && leftover >= best.left - piece.part - waste(best.left))) continue;
      best = board;
    }
    if (!best) {
      best = { left: size, cuts: [], loss: 0 };
      boards.push(best);
    }
    const gap = waste(best.left);
    best.left -= piece.part + gap;
    best.loss += gap;
    losses += gap;
    best.cuts.push(piece.label + ' · ' + show(piece.part));
  }
  return {
    summary: pieces.length + ' pieces across ' + boards.length + ' ' + (boards.length === 1 ? 'board' : 'boards') + '.',
    note: show(losses) + ' ' + unit + ' total kerf. This is a best-fit draft using one stock size.',
    columns: ['Board', 'Pieces in cut order (' + unit + ')', 'Kerf used (' + unit + ')', 'Remaining (' + unit + ')'],
    rows: boards.map((board, i) => [i + 1, board.cuts.join('\n'), show(board.loss), show(board.left)])
  };
}

export const app = {
  slug: 'cut-draft', title: 'Cut Draft', theme: 'earth', action: 'Plan cuts',
  description: 'Arrange stock lengths into a cut list that accounts for material lost to the blade.',
  fields: [
    { id: 'cuts', label: 'Required cuts', kind: 'area', help: 'One label, length, and quantity per line.' },
    { id: 'stock', label: 'Stock length', kind: 'number' },
    { id: 'kerf', label: 'Blade kerf', kind: 'number', initial: '0' },
    { id: 'unit', label: 'Unit for all lengths', initial: 'mm', options: [['mm', 'Millimeters'], ['in', 'Inches']] }
  ],
  sample: { cuts: 'Rail,900,2\nBrace,400,3', stock: '1600', kerf: '3', unit: 'mm' },
  solve
};
