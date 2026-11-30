const raw = new Set(['3fr', 'arw', 'cr2', 'cr3', 'dng', 'erf', 'nef', 'nrw', 'orf', 'pef', 'raf', 'raw', 'rw2', 'srw', 'x3f']);
const jpeg = new Set(['jpg', 'jpeg', 'jpe']);

export function solve({ filenames, view }) {
  const entries = filenames.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!entries.length || entries.length > 5000) throw new Error('Enter between 1 and 5,000 filenames or relative paths.');
  const groups = new Map();
  let ignored = 0;
  for (const original of entries) {
    const file = original.replace(/\\/g, '/').normalize('NFC');
    const match = file.match(/^(.+)\.([a-z0-9]+)$/i);
    const ext = match?.[2].toLowerCase();
    if (!raw.has(ext) && !jpeg.has(ext)) {
      ignored++;
      continue;
    }
    const stem = match[1];
    const key = stem.toLowerCase();
    if (!groups.has(key)) groups.set(key, { stem, raw: [], jpeg: [] });
    groups.get(key)[raw.has(ext) ? 'raw' : 'jpeg'].push(original);
  }
  if (!groups.size) throw new Error('No recognized RAW or JPEG filenames were found.');
  const rows = [];
  let complete = 0;
  for (const entry of groups.values()) {
    let status;
    if (entry.raw.length > 1 || entry.jpeg.length > 1) status = 'Multiple versions · review';
    else if (!entry.raw.length) status = 'Missing RAW';
    else if (!entry.jpeg.length) status = 'Missing JPEG';
    else {
      status = 'Paired';
      complete++;
    }
    if (view === 'all' || status !== 'Paired') rows.push([entry.stem, entry.raw.join('\n'), entry.jpeg.join('\n'), status]);
  }
  return {
    summary: complete + ' complete ' + (complete === 1 ? 'pair' : 'pairs') + ', ' + (groups.size - complete) + ' to review.',
    note: ignored + ' other file entries ignored. Pairs use the same folder and filename stem, ignoring case.',
    columns: ['Stem', 'RAW', 'JPEG', 'Assessment'], rows
  };
}
export const app = {
  slug: 'raw-pair', title: 'RAW Pair List', theme: 'ink', action: 'Check pairs',
  description: 'Find RAW photos without a matching JPEG, and JPEGs without a matching RAW.',
  fields: [
    { id: 'filenames', label: 'Photo filenames', kind: 'area', file: '.txt', help: 'One filename or relative path per line.' },
    { id: 'view', label: 'Result filter', initial: 'all', options: [['all', 'All stems'], ['issues', 'Needs review']] }
  ],
  sample: { filenames: 'day-1/DSC001.NEF\nday-1/DSC001.jpg\nday-1/DSC002.NEF\nday-2/DSC002.jpg\nnotes.txt', view: 'all' },
  solve
};
