function luminance(hex) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function solve({ palette, target }) {
  const colors = palette.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((line, index) => {
    const match = line.match(/^(?:(.+?)\s+)?(#[\da-f]{6})$/i);
    if (!match) throw new Error('Line ' + (index + 1) + ' needs a six-digit hex color, optionally preceded by a label.');
    return [match[1] || 'Color ' + (index + 1), match[2]];
  });
  if (colors.length < 2 || colors.length > 20) throw new Error('Enter between 2 and 20 colors.');
  if (new Set(colors.map(([label]) => label)).size !== colors.length) throw new Error('Use a different label for each color.');
  const threshold = Number(target);
  if (![3, 4.5, 7].includes(threshold)) throw new Error('Choose a contrast threshold.');
  const values = colors.map(([, color]) => luminance(color));
  const pairs = [];
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      const ratio = (Math.max(values[i], values[j]) + 0.05) / (Math.min(values[i], values[j]) + 0.05);
      pairs.push({ a: colors[i][0], b: colors[j][0], ratio, pass: ratio >= threshold });
    }
  }
  pairs.sort((a, b) => a.ratio - b.ratio);
  const pass = pairs.filter(pair => pair.pass).length;
  return {
    summary: pass + ' of ' + pairs.length + ' pairs meet ' + threshold + ':1.',
    note: 'Opaque sRGB colors. Pass or fail uses the full ratio before rounding.',
    swatches: colors,
    columns: ['First color', 'Second color', 'Ratio', 'Threshold'],
    rows: pairs.map(({ a, b, ratio, pass }) => [a, b, ratio.toFixed(3) + ':1', pass ? 'Pass' : 'Below target'])
  };
}

export const app = {
  slug: 'swatch-matrix', title: 'Swatch Matrix', theme: 'earth', action: 'Compare colors',
  description: 'Check every pair in your design palette against a WCAG contrast threshold.',
  fields: [
    { id: 'palette', label: 'Palette', kind: 'area', help: 'One HEX color per line. Add a label before the color if helpful.' },
    { id: 'target', label: 'Contrast target', initial: '4.5', options: [['4.5', '4.5:1 · AA normal text'], ['3', '3:1 · AA large text / non-text'], ['7', '7:1 · AAA normal text']], wide: true }
  ],
  sample: { palette: 'Ink #172D44\nFog #EDF2F9\nCoral #FF8767\nWhite #FFFFFF', target: '4.5' },
  solve
};
