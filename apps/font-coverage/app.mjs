function mapping4(view, start, limit) {
  if (start + 16 > limit) return null;
  const length = view.getUint16(start + 2);
  const end = start + length;
  const doubled = view.getUint16(start + 6);
  if (!doubled || doubled % 2 || end > limit) return null;
  const count = doubled / 2;
  const endCodes = start + 14;
  const startCodes = endCodes + doubled + 2;
  const deltas = startCodes + doubled;
  const ranges = deltas + doubled;
  const glyphStart = ranges + doubled;
  if (glyphStart > end) return null;

  let previous = -1;
  for (let i = 0; i < doubled; i += 2) {
    const from = view.getUint16(startCodes + i);
    const to = view.getUint16(endCodes + i);
    if (from <= previous || to < from) return null;
    previous = to;
  }
  return point => {
    if (point > 0xffff) return 0;
    let low = 0, high = count;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (point > view.getUint16(endCodes + mid * 2)) low = mid + 1;
      else high = mid;
    }
    const index = low * 2;
    if (low === count || point < view.getUint16(startCodes + index)) return 0;
    const shift = view.getInt16(deltas + index);
    const offset = view.getUint16(ranges + index);
    if (!offset) return (point + shift) & 0xffff;
    const codeStart = view.getUint16(startCodes + index);
    const glyph = ranges + index + offset + 2 * (point - codeStart);
    if (glyph < glyphStart || glyph + 2 > end) return 0;
    const id = view.getUint16(glyph);
    return id ? (id + shift) & 0xffff : 0;
  };
}

function mapping12(view, start, limit) {
  if (start + 16 > limit || start + view.getUint32(start + 4) > limit) return null;
  const groups = view.getUint32(start + 12);
  if (16 + groups * 12 > view.getUint32(start + 4)) return null;
  let previous = -1;
  for (let index = 0; index < groups; index++) {
    const group = start + 16 + index * 12;
    const from = view.getUint32(group);
    const to = view.getUint32(group + 4);
    if (from <= previous || to < from || to > 0x10ffff) return null;
    previous = to;
  }
  return point => {
    let low = 0, high = groups;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const group = start + 16 + mid * 12;
      const from = view.getUint32(group);
      const to = view.getUint32(group + 4);
      if (point < from) high = mid;
      else if (point > to) low = mid + 1;
      else return view.getUint32(group + 8) + point - from;
    }
    return 0;
  };
}

export function coverage(buffer) {
  const view = new DataView(buffer);
  if (view.byteLength < 12 || ![0x00010000, 0x4f54544f].includes(view.getUint32(0))) {
    throw new Error('Choose a standalone TrueType (.ttf) or OpenType (.otf) font.');
  }
  const tableCount = view.getUint16(4);
  const directoryEnd = 12 + tableCount * 16;
  if (directoryEnd > view.byteLength) throw new Error('The font table directory is incomplete.');
  let cmap, glyphCount;
  for (let index = 0; index < tableCount; index++) {
    const record = 12 + index * 16;
    const tag = view.getUint32(record);
    const offset = view.getUint32(record + 8);
    const length = view.getUint32(record + 12);
    if (offset < directoryEnd || offset + length > view.byteLength) continue;
    if (tag === 0x636d6170 && length >= 4) cmap = new DataView(buffer, offset, length);
    if (tag === 0x6d617870 && length >= 6) glyphCount = view.getUint16(offset + 4);
  }
  if (!cmap || !glyphCount || cmap.getUint16(0)) throw new Error('The font has an invalid or missing cmap or maxp table.');
  const numRecords = cmap.getUint16(2);
  const recordsEnd = 4 + numRecords * 8;
  if (recordsEnd > cmap.byteLength) throw new Error('The font has an incomplete character map.');
  const tables = new Map();
  for (let index = 0; index < numRecords; index++) {
    const record = 4 + index * 8;
    const platform = cmap.getUint16(record);
    const encoding = cmap.getUint16(record + 2);
    if (platform !== 0 && !(platform === 3 && (encoding === 1 || encoding === 10))) continue;
    const start = cmap.getUint32(record + 4);
    if (start < recordsEnd || start + 2 > cmap.byteLength) continue;
    const format = cmap.getUint16(start);
    const read = format === 12 ? mapping12 : format === 4 ? mapping4 : null;
    if (!read || tables.has(start)) continue;
    const lookup = read(cmap, start, cmap.byteLength);
    if (lookup) tables.set(start, lookup);
  }
  if (!tables.size) throw new Error('The font needs a readable Unicode character map in format 4 or 12.');
  return point => [...tables.values()].some(lookup => {
    const glyph = lookup(point);
    return glyph > 0 && glyph < glyphCount;
  });
}

export async function solve({ files, sample, findings }) {
  if (files.length !== 1 || files[0].size > 24 * 1024 * 1024) {
    throw new Error('Choose one TTF or OTF font up to 24 MiB.');
  }
  if (!sample.trim() || sample.length > 20_000) throw new Error('Enter sample text up to 20,000 characters.');
  const count = new Map();
  for (const character of sample) {
    const point = character.codePointAt(0);
    if (/\p{C}|\p{Variation_Selector}/u.test(character) || character === ' ') continue;
    count.set(point, (count.get(point) ?? 0) + 1);
  }
  if (!count.size) throw new Error('Enter at least one visible character to check.');
  const available = coverage(await files[0].arrayBuffer());
  let missing = 0;
  const rows = [];
  for (const [point, frequency] of count) {
    const mapped = available(point);
    if (!mapped) missing++;
    if (!mapped || findings === 'all') {
      rows.push([String.fromCodePoint(point), 'U+' + point.toString(16).toUpperCase().padStart(4, '0'),
        frequency, mapped ? 'Mapped' : 'Missing']);
    }
  }
  return {
    summary: count.size + (count.size === 1 ? ' character · ' : ' distinct characters · ') + missing + ' missing from the font map',
    note: 'This checks character-to-glyph mappings. Text shaping, variation selectors, and font fallback are outside this check.',
    columns: ['Character', 'Unicode', 'Occurrences', 'Mapping'],
    rows
  };
}

export const app = {
  slug: 'font-coverage', title: 'Font Coverage', theme: 'plum', layout: 'wide', action: 'Check font coverage',
  description: 'Check whether your font maps the characters used in a draft translation, poster, or interface.',
  fields: [
    { id: 'files', label: 'Font file', kind: 'files', types: '.ttf,.otf,font/ttf,font/otf', wide: true },
    { id: 'sample', label: 'Sample text', kind: 'area', rows: 5, file: '.txt', wide: true },
    { id: 'findings', label: 'Rows to show', initial: 'missing', options: [['missing','Missing characters'], ['all','All characters']] }
  ],
  sample: { sample: 'AB Ω ∑ 😀 é é', findings: 'all',
    files: [['studio-fixture.ttf', { base64: 'AAEAAAAKAIAAAwAgT1MvMkWiRfMAAAEoAAAAYGNtYXAHNfGrAAABlAAAAHhnbHlm9tTRRwAAAhgAAACKaGVhZC/u4ksAAACsAAAANmhoZWEFcAIAAAAA5AAAACRobXR4AyABLAAAAYgAAAAMbG9jYQBSAHsAAAIMAAAADG1heHAABwAGAAABCAAAACBuYW1lR/1eYAAAAqQAAAG2cG9zdHKibpAAAARcAAAAMgABAAAAAQAAN08ftV8PPPUAAwPoAAAAAOdFTzcAAAAA50VPNwBkAFoB6gKjAAAAAwACAAAAAAAAAAEAAAMg/zgAAAJYAGQAbgHqAAEAAAAAAAAAAAAAAAAAAAABAAEAAAAFAAQAAQAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwJYAZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACBAgAAAAAAAAAAAAAAPz8/PwAAAEH//wMg/zgAAAMgAMgAAAAAAAAAAAAAAAAAAAAgAAACWABkAGQAZABkAGQAAAADAAAAAwAAABwAAwABAAAAHAADAAoAAABEAAQAKAAAAAYABAABAAIAQgOp//8AAABBA6n////A/FoAAQAAAAAAAAAMAAAAAAA0AAAAAAAAAAMAAABBAAAAQgAAAAEAAAOpAAADqQAAAAMAAfYAAAH2AAAAAAQAAAANABsAKQA3AEUAAQBkAFoB6gKjAAMAADcRIRFkAYZaAkn9twABAGQAWgHqAqMAAwAANxEFEWQBhloCSTL96QAAAQBkAFoB6gKjAAMAADcRBRFkAYZaAklk/hsAAAEAZABaAeoCowADAAA3EQURZAGGWgJJlv5NAAABAGQAWgHqAqMAAwAANxEFEWQBhloCScj+fwAAAAAAAAoAfgABAAAAAAABABwAAAABAAAAAAACAAcAHAABAAAAAAADACEAIwABAAAAAAAEACQARAABAAAAAAAGACEAIwADAAEECQABADgAaAADAAEECQACAA4AoAADAAEECQADAEIArgADAAEECQAEAEgA8AADAAEECQAGAEIArlN0dWRpbyBHbHlwaCBNYXBwaW5nIEZpeHR1cmVSZWd1bGFyU3R1ZGlvR2x5cGhNYXBwaW5nRml4dHVyZS1SZWd1bGFyU3R1ZGlvIEdseXBoIE1hcHBpbmcgRml4dHVyZSBSZWd1bGFyAFMAdAB1AGQAaQBvACAARwBsAHkAcABoACAATQBhAHAAcABpAG4AZwAgAEYAaQB4AHQAdQByAGUAUgBlAGcAdQBsAGEAcgBTAHQAdQBkAGkAbwBHAGwAeQBwAGgATQBhAHAAcABpAG4AZwBGAGkAeAB0AHUAcgBlAC0AUgBlAGcAdQBsAGEAcgBTAHQAdQBkAGkAbwAgAEcAbAB5AHAAaAAgAE0AYQBwAHAAaQBuAGcAIABGAGkAeAB0AHUAcgBlACAAUgBlAGcAdQBsAGEAcgAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAACQAJQCfAQIFc21pbGUAAA==', type: 'font/ttf' }]] },
  solve
};
