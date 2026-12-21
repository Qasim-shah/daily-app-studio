import { columnIndex, table } from './common.mjs';

const digits = [[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];
function roman(number) {
  let text = '';
  for (const [value, symbol] of digits) {
    text += symbol.repeat(Math.floor(number / value));
    number %= value;
  }
  return text;
}

export function solve({ total, sections, lookups }) {
  const count = Number(total);
  if (!Number.isInteger(count) || count < 1 || count > 3000) throw new Error('Enter a PDF length from 1 to 3,000 pages.');
  const input = table(sections, 'The section CSV');
  const fields = ['Section', 'PDFStart', 'First', 'Style'].map(name => columnIndex(input.columns, name));
  if (!input.rows.length || input.rows.length > 100) throw new Error('Enter 1 to 100 sections.');
  const names = new Set(), starts = new Set();
  const ranges = input.rows.map((row, index) => {
    const [name, from, initial, style] = fields.map(column => row[column].trim());
    const start = Number(from), first = Number(initial);
    if (!name || names.has(name) || !Number.isInteger(start) || start < 1 || start > count || starts.has(start) ||
        !['decimal','roman','ROMAN','blank'].includes(style) ||
        (style !== 'blank' && (!Number.isInteger(first) || first < 1 || first > 1000000))) {
      throw new Error('Check the section name, PDF start, first number, and style on record ' + (index + 2) + '.');
    }
    names.add(name);
    starts.add(start);
    return { name, start, first, style };
  }).sort((a,b) => a.start - b.start);
  if (ranges[0].start !== 1) throw new Error('Start the first section at PDF page 1.');
  const mapping = [];
  for (const [index, part] of ranges.entries()) {
    const end = ranges[index + 1]?.start ?? count + 1;
    if (part.style.toLowerCase() === 'roman' && part.first + end - part.start - 1 > 3999) {
      throw new Error('Roman labels in section ' + part.name + ' exceed 3999.');
    }
    for (let page = part.start; page < end; page++) {
      const number = part.first + page - part.start;
      const label = part.style === 'blank' ? '' : part.style === 'decimal' ? String(number) :
        part.style === 'ROMAN' ? roman(number) : roman(number).toLowerCase();
      mapping.push({ name: part.name, page, label });
    }
  }
  let unresolved = 0;
  const rows = [];
  if (lookups.trim()) {
    const requests = table(lookups, 'The lookup CSV');
    if (!requests.rows.length || requests.rows.length > 300) throw new Error('Use 1 to 300 label lookups.');
    const labelColumn = columnIndex(requests.columns, 'Label');
    const sectionColumn = requests.columns.indexOf('Section');
    for (const [index,row] of requests.rows.entries()) {
      const label = row[labelColumn].trim(), name = row[sectionColumn]?.trim() ?? '';
      if (!label) throw new Error('Enter a printed label on lookup record ' + (index + 2) + '.');
      const results = mapping.filter(page => page.label === label && (!name || page.name === name));
      if (results.length !== 1) unresolved++;
      if (!results.length) rows.push([name || 'Any', label, '—', 'Label missing']);
      else for (const page of results) rows.push([page.name, label, page.page, results.length === 1 ? 'Matched' : 'Multiple sections match']);
    }
  } else {
    for (const {name,label,page} of mapping) rows.push([name,label || '—',page,label ? 'Mapped' : 'Unnumbered']);
  }
  return {
    summary: count + (count === 1 ? ' PDF page mapped · ' : ' PDF pages mapped · ') + unresolved + (unresolved === 1 ? ' lookup to review' : ' lookups to review'),
    note: 'PDF positions are one-based and include covers and unnumbered pages.',
    columns: ['Section', 'Printed label', 'PDF position', 'Finding'], rows
  };
}

export const app = {
  slug: 'pdf-page-map', title: 'PDF Page Map', theme: 'earth', layout: 'wide', action: 'Map printed labels',
  description: 'Translate printed page labels into PDF viewer positions across covers, Roman-numeral front matter and numbered sections.',
  fields: [
    { id: 'total', label: 'Total PDF pages', kind: 'number' },
    { id: 'sections', label: 'Page sections CSV', kind: 'area', rows: 7, file: '.csv', help: 'Use Section, PDFStart, First, and Style. Choose decimal, roman, ROMAN, or blank.' },
    { id: 'lookups', label: 'Printed labels CSV (optional)', kind: 'area', rows: 5, file: '.csv', help: 'Use Label and optional Section. Leave empty to show the complete map.' }
  ],
  sample: { total: '12', sections: 'Section,PDFStart,First,Style\nCover,1,,blank\nFront,2,1,roman\nBody,5,1,decimal',
    lookups: 'Section,Label\nFront,ii\nBody,4\nBody,9' }, solve
};
