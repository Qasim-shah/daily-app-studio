import { bitmapBlob } from './common.mjs';

export function chooseLayer(width, depth, cartonWidth, cartonDepth) {
  const patterns = [
    { direction: 'Rows', stripArea: depth, rowArea: width },
    { direction: 'Columns', stripArea: width, rowArea: depth }
  ];
  let best = { count: 0, straight: 0, turned: 0, direction: 'Rows' };
  for (const { direction, stripArea, rowArea } of patterns) {
    const along = direction === 'Rows' ? cartonWidth : cartonDepth;
    const across = direction === 'Rows' ? cartonDepth : cartonWidth;
    const perStraight = Math.floor(rowArea / along);
    const perTurned = Math.floor(rowArea / across);
    const maxStraight = perStraight ? Math.floor(stripArea / across) : 0;
    if (maxStraight > 10_000) throw new Error('Increase carton size or reduce the layer dimensions.');
    for (let straight = 0; straight <= maxStraight; straight++) {
      const turned = perTurned ? Math.floor((stripArea - straight * across) / along) : 0;
      const count = straight * perStraight + turned * perTurned;
      if (count > best.count) best = { count, straight, turned, direction, perStraight, perTurned };
    }
  }
  return best;
}

function measure(value, name) {
  if (!/^\d{1,4}(?:\.\d{1,2})?$/.test(value.trim()) || +value <= 0) {
    throw new Error('Enter a positive ' + name + ' with up to two decimal places.');
  }
  return Math.round(+value * 100);
}

export async function solve(values) {
  const width = measure(values.width, 'area width');
  const depth = measure(values.depth, 'area depth');
  const boxWidth = measure(values.boxWidth, 'carton width');
  const boxDepth = measure(values.boxDepth, 'carton depth');
  const unit = values.unit === 'in' ? 'in' : 'cm';
  const layout = chooseLayer(width, depth, boxWidth, boxDepth);
  if (layout.count > 1000) throw new Error('Choose dimensions with up to 1,000 cartons per layer.');
  if (!layout.count) throw new Error('The carton does not fit in either orientation.');
  const columns = ['Carton', 'Left (' + unit + ')', 'Top (' + unit + ')', 'Width (' + unit + ')', 'Depth (' + unit + ')'];
  const rows = [];
  const canvas = document.createElement('canvas');
  const scale = 650 / Math.max(width, depth);
  canvas.width = Math.max(1, Math.ceil(width * scale));
  canvas.height = Math.max(1, Math.ceil(depth * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e8ebea';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const acrossRows = layout.direction === 'Rows';
  let position = 0;
  for (const [turned, strips, perStrip] of [[false, layout.straight, layout.perStraight], [true, layout.turned, layout.perTurned]]) {
    const rectW = turned ? boxDepth : boxWidth;
    const rectH = turned ? boxWidth : boxDepth;
    for (let strip = 0; strip < strips; strip++) {
      for (let index = 0; index < perStrip; index++) {
        const x = acrossRows ? index * rectW : position;
        const y = acrossRows ? position : index * rectH;
        rows.push([rows.length + 1, x / 100, y / 100, rectW / 100, rectH / 100]);
        ctx.fillStyle = turned ? '#e1ba8e' : '#8fb8ab';
        ctx.fillRect(x * scale, y * scale, rectW * scale, rectH * scale);
        ctx.strokeStyle = '#263733';
        ctx.strokeRect(x * scale + .5, y * scale + .5, rectW * scale - 1, rectH * scale - 1);
      }
      position += acrossRows ? rectH : rectW;
    }
  }
  const fill = 100 * layout.count * boxWidth * boxDepth / (width * depth);
  const straight = Math.max(Math.floor(width / boxWidth) * Math.floor(depth / boxDepth),
    Math.floor(width / boxDepth) * Math.floor(depth / boxWidth));
  return {
    summary: layout.count + (layout.count === 1 ? ' carton' : ' cartons') + ' per layer · ' + fill.toFixed(1) + '% area filled',
    note: layout.direction + ' give the best result among tested strip layouts. A single orientation fits ' + straight +
      '. The diagram covers the footprint of one layer.',
    image: { blob: await bitmapBlob(canvas), alt: 'Top-down carton footprint plan with outlined rectangles' },
    columns,
    rows
  };
}

export const app = {
  slug: 'case-layer', title: 'Case Layer', theme: 'green', layout: 'wide', action: 'Compare carton layouts',
  description: 'Plan one layer of identical cartons on a rectangular surface. Compare rows, columns, and mixed orientations.',
  fields: [
    { id: 'width', label: 'Area width' },
    { id: 'depth', label: 'Area depth' },
    { id: 'boxWidth', label: 'Carton width' },
    { id: 'boxDepth', label: 'Carton depth' },
    { id: 'unit', label: 'Unit for all measurements', initial: 'cm', options: [['cm', 'Centimeters'], ['in', 'Inches']] }
  ],
  sample: { width: '120', depth: '100', boxWidth: '40', boxDepth: '30', unit: 'cm' },
  solve
};
