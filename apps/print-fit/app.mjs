export function solve({ pixelsWide, pixelsHigh, paperWide, paperHigh, unit, density, mode }) {
  const pxWidth = Number(pixelsWide), pxHeight = Number(pixelsHigh);
  const paperWidth = Number(paperWide), paperHeight = Number(paperHigh);
  const target = Number(density);
  const factors = { in: 1, cm: 2.54, mm: 25.4 };
  if (![pxWidth, pxHeight].every(n => Number.isInteger(n) && n > 0 && n <= 100000) ||
      ![paperWidth, paperHeight, target].every(n => Number.isFinite(n) && n > 0 && n <= 10000) || !Object.hasOwn(factors, unit)) {
    throw new Error('Enter positive pixel dimensions, print dimensions, and a target PPI.');
  }
  const factor = factors[unit];
  const requestedW = paperWidth / factor;
  const requestedH = paperHeight / factor;
  const fill = mode === 'fill';
  const ratios = [pxWidth / requestedW, pxHeight / requestedH];
  const ppi = fill ? Math.min(...ratios) : Math.max(...ratios);
  if (!Number.isFinite(ppi)) throw new Error('Increase the print dimensions.');
  // An exact inch equivalent can acquire a few ULPs in metric conversion.
  const atTarget = Math.abs(ppi-target) <= 4*Number.EPSILON*Math.max(target,ppi);
  const meets = atTarget || ppi > target;
  const shown = atTarget ? String(target) : Number(ppi.toFixed(1))===target
    ? (meets ? 'Just above ' : 'Just below ') + target : ppi.toFixed(1);
  const usedW = fill ? requestedW : pxWidth / ppi;
  const usedH = fill ? requestedH : pxHeight / ppi;
  const extent = inches => (inches * factor).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 3, useGrouping: false }) + ' ' + unit;
  const px = value => Math.max(0, Math.round(value)) + ' px';
  return {
    summary: shown + ' PPI · ' + (meets ? 'Meets ' : 'Below ') + target + ' PPI target',
    note: fill ? 'Fill keeps the center of the image and estimates the crop on each side.' : 'Fit shows the complete image and estimates blank space on each side.',
    columns: ['Measure', 'Width', 'Height'],
    rows: [
      ['Largest uncropped print at target PPI', extent(pxWidth / target), extent(pxHeight / target)],
      ['Printed image', extent(usedW), extent(usedH)],
      [fill ? 'Trim per side' : 'Blank per side', fill ? px((pxWidth - usedW * ppi) / 2) : extent(Math.max(0, (requestedW - usedW) / 2)), fill ? px((pxHeight - usedH * ppi) / 2) : extent(Math.max(0, (requestedH - usedH) / 2))],
      ['Minimum source pixels for full target size', Math.ceil(requestedW * target - 1e-9) + ' px', Math.ceil(requestedH * target - 1e-9) + ' px']
    ]
  };
}
export const app = {
  slug: 'print-fit', title: 'Print Fit', theme: 'earth', action: 'Check print size',
  description: 'Check print resolution and estimate the crop or margins before sending an image to print.',
  fields: [
    { id: 'pixelsWide', label: 'Image width', kind: 'number', help: 'Pixels' },
    { id: 'pixelsHigh', label: 'Image height', kind: 'number', help: 'Pixels' },
    { id: 'paperWide', label: 'Print width', kind: 'number' },
    { id: 'paperHigh', label: 'Print height', kind: 'number' },
    { id: 'unit', label: 'Print unit', initial: 'in', options: [['in', 'Inches'], ['cm', 'Centimeters'], ['mm', 'Millimeters']] },
    { id: 'density', label: 'Target PPI', kind: 'number', initial: '300' },
    { id: 'mode', label: 'Image placement', initial: 'fit', options: [['fit', 'Fit · keep the whole image'], ['fill', 'Fill · crop to frame']], wide: true }
  ],
  sample: { pixelsWide: '1800', pixelsHigh: '1200', paperWide: '6', paperHigh: '8', unit: 'in', density: '300', mode: 'fit' },
  solve
};
