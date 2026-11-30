const strict = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
const numeric = text => /^\d+$/.test(text);
const lexical = (a, b) => a > b ? 1 : a < b ? -1 : 0;
const integer = (a, b) => lexical(a.length, b.length) || lexical(a, b);

function compare(a, b) {
  for (let i = 0; i < 3; i++) {
    const change = integer(a.core[i], b.core[i]);
    if (change) return change;
  }
  if (!a.pre.length || !b.pre.length) return lexical(Number(!a.pre.length), Number(!b.pre.length));
  for (let i = 0; i < Math.min(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i], y = b.pre[i];
    const xNum = numeric(x), yNum = numeric(y);
    const change = xNum && yNum ? integer(x, y) : xNum !== yNum ? (xNum ? -1 : 1) : lexical(x, y);
    if (change) return change;
  }
  return lexical(a.pre.length, b.pre.length);
}

export function solve({ listing, order }) {
  const lines = listing.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!lines.length || lines.length > 5000) throw new Error('Enter 1 to 5,000 versions.');
  const good = [], bad = [];
  for (const version of lines) {
    const match = strict.exec(version);
    const pre = match?.[4]?.split('.') ?? [];
    if (!match || pre.some(part => numeric(part) && part.length > 1 && part.startsWith('0'))) bad.push(version);
    else good.push({ version, core: match.slice(1, 4), pre });
  }
  good.sort((a, b) => compare(a, b) * (order === 'new' ? -1 : 1));
  return {
    summary: good.length + ' valid, ' + bad.length + ' invalid.',
    note: 'Semantic Versioning 2.0 precedence ignores build metadata. Equal versions keep input order.',
    columns: ['Position', 'Version', 'Assessment'],
    rows: [...good.map((value, i) => [i + 1, value.version, value.pre.length ? 'Prerelease' : 'Release']), ...bad.map(version => ['', version, 'Invalid SemVer'])]
  };
}

export const app = {
  slug: 'version-order', title: 'Version Order', theme: 'plum', action: 'Sort versions',
  description: 'Order semantic versions correctly when a release list mixes stable and prerelease builds.',
  fields: [
    { id: 'listing', label: 'Versions', kind: 'area', file: '.txt', help: 'One version per line, such as 2.3.1-rc.2.' },
    { id: 'order', label: 'Sort order', initial: 'new', options: [['new', 'Highest precedence first'], ['old', 'Lowest precedence first']] }
  ],
  sample: { listing: '2.0.0-rc.10\n2.0.0\n2.0.0-rc.2\n1.9.0\n2.00.1', order: 'new' },
  solve
};
