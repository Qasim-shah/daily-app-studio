const unitScale = { '': 1, px: 1, in: 96, cm: 96 / 2.54, mm: 96 / 25.4, q: 96 / 101.6, pt: 4 / 3, pc: 16 };
const numberPattern = '[+-]?(?:[0-9]+(?:\\.[0-9]*)?|\\.[0-9]+)(?:[eE][+-]?[0-9]+)?';
const absolute = new RegExp('^(' + numberPattern + ')(px|in|cm|mm|q|pt|pc)?$', 'i');
const floatList = new RegExp('^' + numberPattern + '(?:(?:\\s*,\\s*|\\s+)' + numberPattern + '){3}$');
const align = /^(?:none|x(?:Min|Mid|Max)Y(?:Min|Mid|Max)(?:\s+(?:meet|slice))?)$/;
const display = value => String(Number(value.toFixed(3)));

function fixed(value) {
  const match = value.match(absolute);
  if (!match) return null;
  const pixels = Number(match[1]) * unitScale[(match[2] ?? '').toLowerCase()];
  return Number.isFinite(pixels) && pixels >= 0 ? pixels : null;
}

export function inspect(svg) {
  if (/<!\s*(?:doctype|entity)\b/i.test(svg)) throw new Error('Use an SVG without document type or entity declarations.');
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = doc.documentElement;
  if (root.localName !== 'svg' || root.namespaceURI !== 'http://www.w3.org/2000/svg' ||
      doc.getElementsByTagName('parsererror').length) throw new Error('Expected a well-formed standalone SVG.');
  const width = root.getAttribute('width')?.trim() ?? '';
  const height = root.getAttribute('height')?.trim() ?? '';
  const view = root.getAttribute('viewBox')?.trim() ?? '';
  const aspect = root.getAttribute('preserveAspectRatio')?.trim() ?? 'xMidYMid meet';
  const w = fixed(width), h = fixed(height);
  const findings = [];
  if (root.hasAttribute('style') || root.getElementsByTagNameNS(root.namespaceURI,'style').length) {
    findings.push('Styles can override the declared dimensions');
  }
  if (w === null || h === null) findings.push('Missing, relative, or unsupported viewport dimensions');
  else if (!w || !h) findings.push('Zero-size declared viewport');
  if (!view) findings.push('No viewBox');
  const coords = floatList.test(view) ? view.split(/[\s,]+/).map(Number) : [];
  const valid = coords.length && coords.every(Number.isFinite) && coords[2] > 0 && coords[3] > 0;
  if (view && !valid) findings.push('Invalid or zero-size viewBox');
  if (!align.test(aspect)) findings.push('Unsupported preserveAspectRatio value');
  if (valid && w > 0 && h > 0 && align.test(aspect)) {
    const [,,, vh] = coords;
    const vw = coords[2];
    const xScale = w / vw;
    const yScale = h / vh;
    if (Math.abs(xScale / yScale - 1) > .001) {
      if (aspect === 'none') findings.push('Different horizontal and vertical scaling');
      else if (aspect.endsWith('slice')) findings.push('ViewBox clipped to fill viewport');
      else findings.push('ViewBox fits with unused viewport space');
    }
  }
  return [width || 'Absent', height || 'Absent', w === null || h === null ? 'Context-dependent' :
    display(w) + ' × ' + display(h), view || 'Absent', aspect, findings.join(' · ') || 'Declared ratios agree'];
}

export async function solve({ files }) {
  if (!files.length || files.length > 20) throw new Error('Choose 1 to 20 SVG files.');
  if (files.some(file => file.size > 1024 * 1024)) throw new Error('Choose SVG files up to 1 MiB each.');
  const rows = [];
  let flagged = 0;
  for (const file of files) {
    let cells;
    try {
      cells = inspect(await file.text());
    } catch (error) {
      cells = ['—', '—', '—', '—', '—', error.message];
    }
    if (cells.at(-1) !== 'Declared ratios agree') flagged++;
    rows.push([file.name, ...cells]);
  }
  return {
    summary: rows.length + (rows.length === 1 ? ' SVG · ' : ' SVGs · ') + flagged + ' to review',
    note: 'This compares SVG attributes and absolute units. Layout and CSS in the destination app can affect displayed size.',
    columns: ['File', 'Width', 'Height', 'Viewport (CSS px)', 'ViewBox', 'Aspect setting', 'Finding'],
    rows
  };
}
export const app = {
  slug: 'svg-sizing-desk', title: 'SVG Sizing Desk', theme: 'blue', layout: 'wide', action: 'Check SVG sizes',
  description: 'Review declared SVG sizes, viewBox ratios, and scaling behavior before handing off a batch of assets.',
  fields: [{ id: 'files', label: 'SVG assets', kind: 'files', types: '.svg,image/svg+xml', wide: true,
    help: 'Choose up to 20 SVGs. Each file is analyzed as text.' }],
  sample: { files: [
    ['header.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="60" viewBox="0 0 300 100"/>'],
    ['mark.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="1in" height="1in" viewBox="0 0 24 24"/>']
  ] },
  solve
};
