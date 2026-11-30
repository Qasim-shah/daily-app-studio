const reserved = /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i;
function names(text) {
  return text.split(/\r?\n/).filter(line => line.trim());
}
function valid(name) {
  return new TextEncoder().encode(name).length <= 250 && !/[<>:"/\\|?*\x00-\x1f]/.test(name) && !/[. ]$/.test(name) && !reserved.test(name);
}
const key = name => name.normalize('NFC').toLowerCase();

export function solve({ source, prefix, start, padding, occupied }) {
  const originals = names(source);
  if (!originals.length || originals.length > 1000) throw new Error('Enter between 1 and 1,000 filenames.');
  if (!valid(prefix) || !/^[\p{L}\p{N}_ -]+$/u.test(prefix) || prefix.length > 140) throw new Error('Use a short prefix with letters, numbers, spaces, underscores, or hyphens.');
  const first = Number(start), width = Number(padding);
  if (!/^\d+$/.test(start) || first > 999999 || ![2, 3, 4, 5].includes(width)) throw new Error('Use a start number from 0 to 999999 and a padding width of 2 to 5.');
  if (originals.some(name => !valid(name))) throw new Error('Use bare filenames without paths or reserved characters.');
  const other = names(occupied);
  if (other.some(name => !valid(name))) throw new Error('Existing filenames must also be bare filenames.');
  const taken = new Set(other.map(key));
  const byOriginal = new Map();
  for (const name of originals) byOriginal.set(key(name), (byOriginal.get(key(name)) ?? 0) + 1);
  const rows = originals.map((old, index) => {
    const dot = old.lastIndexOf('.');
    const extension = dot > 0 ? old.slice(dot) : '';
    const next = prefix + '-' + String(first + index).padStart(width, '0') + extension;
    let status = 'Ready';
    if (!valid(next)) status = 'Invalid proposed name';
    else if (byOriginal.get(key(old)) > 1) status = 'Repeated original name';
    else if (taken.has(key(next)) || (key(old) !== key(next) && byOriginal.has(key(next)))) status = 'Name already in use';
    else if (old === next) status = 'Unchanged';
    return [old, next, status];
  });
  const flags = rows.filter(row => !['Ready', 'Unchanged'].includes(row[2])).length;
  return {
    summary: rows.length + ' filenames planned. ' + flags + ' ' + (flags === 1 ? 'needs' : 'need') + ' review.',
    note: 'Conflicts include case-only matches. Download the map to use as a rename checklist.',
    columns: ['Original', 'Proposed', 'Assessment'], rows
  };
}
export const app = {
  slug: 'name-pass', title: 'Name Pass', theme: 'plum', action: 'Preview names',
  description: 'Plan sequential filenames and catch collisions before renaming a batch.',
  fields: [
    { id: 'source', label: 'Filenames to rename', kind: 'area', help: 'One filename per line, in the order you want to number them.' },
    { id: 'occupied', label: 'Other filenames in the folder', kind: 'area', help: 'Optional. One existing filename per line.', rows: 3 },
    { id: 'prefix', label: 'New prefix' },
    { id: 'start', label: 'Start number', kind: 'number', initial: '1' },
    { id: 'padding', label: 'Number padding', initial: '3', options: [['2', '2 digits'], ['3', '3 digits'], ['4', '4 digits'], ['5', '5 digits']] }
  ],
  sample: { source: 'DSC1553.JPG\nDSC1554.JPG\ncover.png', occupied: 'lookbook-002.jpg', prefix: 'lookbook', start: '1', padding: '3' },
  solve
};
