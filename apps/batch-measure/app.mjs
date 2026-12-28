import { csvRows } from './common.mjs';

const glyphs = new Map([['¼', '1/4'], ['½', '1/2'], ['¾', '3/4'], ['⅓', '1/3'], ['⅔', '2/3'], ['⅛', '1/8'], ['⅜', '3/8'], ['⅝', '5/8'], ['⅞', '7/8']]);

function quantity(raw) {
  const text = [...raw].map(ch => glyphs.has(ch) ? ' ' + glyphs.get(ch) : ch).join('').trim();
  const fraction = text.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (fraction && Number(fraction[3]) > 0) return Number(fraction[1] || 0) + Number(fraction[2]) / Number(fraction[3]);
  if (/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) return Number(text);
  return NaN;
}

export function solve({ ingredients, original, desired, format }) {
  const from = Number(original);
  const to = Number(desired);
  if (![from, to].every(value => value > 0 && Number.isFinite(value) && value <= 10000)) throw new Error('Enter positive serving counts, up to 10,000.');
  const ratio = to / from;
  if (!(ratio > 0)) throw new Error('These serving counts are too far apart to scale.');
  if (!Number.isFinite(ratio) || ratio > 1e6) throw new Error('Use a scale factor of 1,000,000 or less.');
  // Preserve small nonzero quantities instead of rounding them to zero.
  const numeric = value => value > 0 && value < 0.01
    ? String(Number(value.toPrecision(6)))
    : value.toLocaleString('en-US', { maximumFractionDigits: 4, useGrouping: false });
  const display = value => {
    if (format !== 'eighths') return numeric(value);
    const eighths = Math.round(value * 8);
    if (!eighths && value > 0) return '< 1/8';
    const whole = Math.floor(eighths / 8);
    let rest = eighths % 8;
    if (!rest) return String(whole);
    let base = 8;
    while (rest % 2 === 0) {
      rest /= 2;
      base /= 2;
    }
    return (whole ? whole + ' ' : '') + rest + '/' + base;
  };
  const data = csvRows(ingredients);
  if (data.length > 150) throw new Error('Use up to 150 ingredients.');
  const rows = data.map(([amount, unit, item, ...extra], i) => {
    const value = quantity(amount);
    if (!Number.isFinite(value) || value < 0 || value > 1e6 || !item?.trim() || extra.length) throw new Error('Line ' + (i + 1) + ' needs a valid amount, a unit, and an ingredient name.');
    const scaled = value * ratio;
    if (value > 0 && scaled === 0) throw new Error('Line ' + (i + 1) + ' is too small to scale.');
    return [item.trim(), amount.trim(), display(scaled), unit.trim()];
  });
  return {
    summary: 'Scaled ' + rows.length + ' ' + (rows.length === 1 ? 'ingredient' : 'ingredients') + ' from ' + from + ' to ' + to + ' servings.',
    note: 'Units stay as entered. ' + (format === 'eighths' ? 'Scaled amounts are rounded to the nearest eighth.' : 'Amounts below 0.01 retain up to six significant digits. Other amounts show up to four decimal places.'),
    columns: ['Ingredient', 'Original amount', 'Scaled amount', 'Unit'], rows
  };
}
export const app = {
  slug: 'batch-measure', title: 'Batch Measure', theme: 'earth', action: 'Scale recipe',
  description: 'Scale a recipe to a new serving count, including mixed fractions and common fraction symbols.',
  fields: [
    { id: 'ingredients', label: 'Ingredients', kind: 'area', help: 'One amount, unit, ingredient per line. Leave the unit blank for countable items.', rows: 6 },
    { id: 'original', label: 'Original servings', kind: 'number' },
    { id: 'desired', label: 'Desired servings', kind: 'number' },
    { id: 'format', label: 'Result format', initial: 'decimal', options: [['decimal', 'Decimals'], ['eighths', 'Nearest eighth']], wide: true }
  ],
  sample: { ingredients: '1 1/2,cup,flour\n¾,cup,milk\n2,,eggs', original: '4', desired: '6', format: 'eighths' },
  solve
};
