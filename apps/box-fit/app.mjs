import { csvRows } from './common.mjs';

const numberText = number => number.toLocaleString('en-US', { maximumFractionDigits: 4, useGrouping: false });
export function solve({ length, width, height, padding, boxes, rotations, unit, view }) {
  const sizes = [length, width, height].map(Number);
  const gap = Number(padding);
  if (sizes.some(n => !Number.isFinite(n) || n <= 0 || n > 100000) || !Number.isFinite(gap) || gap < 0 || gap > 1000) throw new Error('Enter positive item dimensions and a valid amount of padding per side.');
  if (!['mm', 'in'].includes(unit)) throw new Error('Choose a unit.');
  const dimensions = sizes.map(value => value + 2 * gap);
  const turns = rotations === 'upright' ? [[0, 1, 2], [1, 0, 2]] : [[0, 1, 2], [1, 0, 2], [1, 2, 0], [0, 2, 1], [2, 0, 1], [2, 1, 0]];
  const input = csvRows(boxes);
  if (input.length > 100) throw new Error('Use up to 100 box sizes.');
  const matches = input.map(([name, a, b, c, ...other], index) => {
    const box = [a, b, c].map(Number);
    if (!name.trim() || other.length || box.some(n => !Number.isFinite(n) || n <= 0 || n > 100000)) throw new Error('Line ' + (index + 1) + ' needs a name and three positive inside dimensions.');
    let best = null, closest = null;
    for (const order of turns) {
      const oriented = order.map(axis => dimensions[axis]);
      const clearance = box.map((value, i) => value - oriented[i]);
      const tightest = Math.min(...clearance);
      const deficits = clearance.map(n => n < -1e-9 ? -n : 0);
      const total = deficits.reduce((sum,n)=>sum+n,0);
      if (!closest || total < closest.total) closest = {oriented,deficits,total};
      if (tightest >= -1e-9 && (!best || tightest > best.tightest)) best = { oriented, tightest: Math.max(0, tightest) };
    }
    return { name, box, best, closest, volume: box.reduce((product, side) => product * side, 1) };
  });
  matches.sort((a, b) => Number(Boolean(b.best)) - Number(Boolean(a.best)) || a.volume - b.volume);
  const count = matches.filter(box => box.best).length;
  const ranked = [...matches].sort((a,b)=>a.closest.total-b.closest.total || a.volume-b.volume);
  const plan = {
    facts:[['Fits',count],['Too small',matches.length-count],[count ? 'Smallest fit':'Closest box',ranked[0].name]],
    advice:count ? 'Check the padded orientation before packing. Compare inside dimensions.' : 'No exact fit. Use the sizing report to see which inside dimensions need to grow.'
  };
  if (view === 'detail') {
    const format = n => n > 0 && n < 0.0001 ? '<0.0001' : numberText(n);
    return {
      plan,summary:'Extra inside space needed in ' + unit,
      note:'Each row minimizes the sum of missing lengths across allowed orientations. Zero means that axis fits.',
      columns:['Box','Padded L × W × H','Add length','Add width','Add height','Total increase'],
      rows:ranked.map(({name,best,closest}) => [name,(best ?? closest).oriented.map(numberText).join(' × '),...closest.deficits.map(format),format(closest.total)])
    };
  }
  return {
    plan,
    summary: count + ' of ' + matches.length + ' box sizes fit.',
    note: 'Fit uses inside dimensions and padding on each side of one item. Fitting boxes are ordered by volume.',
    columns: ['Box', 'Inside L × W × H (' + unit + ')', 'Padded orientation (' + unit + ')', 'Tightest total clearance (' + unit + ')', 'Assessment'],
    rows: matches.map(({ name, box, best }) => [name, box.map(numberText).join(' × '), best?.oriented.map(numberText).join(' × ') ?? '', best ? numberText(best.tightest) : '', best ? 'Fits' : 'Too small'])
  };
}
export const app = {
  slug: 'box-fit', title: 'Box Fit', theme: 'green', action: 'Check box sizes',
  description: 'Compare box sizes for one item, allowing for protective padding and rotation.',
  fields: [
    { id: 'length', label: 'Item length', kind: 'number' },
    { id: 'width', label: 'Item width', kind: 'number' },
    { id: 'height', label: 'Item height', kind: 'number' },
    { id: 'padding', label: 'Padding per side', kind: 'number', initial: '0' },
    { id: 'unit', label: 'Unit for all lengths', initial: 'mm', options: [['mm', 'Millimeters'], ['in', 'Inches']] },
    { id: 'rotations', label: 'Allowed rotation', initial: 'any', options: [['any', 'Any orientation'], ['upright', 'Keep height upright']] },
    { id: 'boxes', label: 'Box sizes', kind: 'area', help: 'One name, inside length, inside width, and inside height per line.' },
    { id:'view', label:'Box report', initial:'all', options:[['all','Check fit'],['detail','Missing space by axis']] }
  ],
  sample: { length: '80', width: '55', height: '40', padding: '5', boxes: 'Slim,90,60,55\nCube,95,95,95\nBookfold,67,92,51', rotations: 'any', unit: 'mm' },
  solve
};
