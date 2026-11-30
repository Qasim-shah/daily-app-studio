import { csvRows } from './common.mjs';

export function solve({ input, required, unique }) {
  const [header, ...data] = csvRows(input);
  const rules = [...new Set(required.split(',').map(s => s.trim()).filter(Boolean))];
  const positions = rules.map(name => [name, header.indexOf(name)]);
  const rows = [];
  const keys = new Map();
  const seen = new Set();
  const add = (...issue) => {
    if (rows.length >= 50_000) throw new Error('This file exceeds 50,000 findings. Check it in smaller batches.');
    rows.push(issue);
  };
  header.forEach((name, index) => {
    if (!name.trim()) add(1, 'Blank column name', 'Column ' + (index + 1));
    if (seen.has(name)) add(1, 'Duplicate column name', name);
    seen.add(name);
  });
  for (const [name, index] of positions) if (index < 0) add(1, 'Missing required column', name);
  const uniqueName = unique.trim();
  const keyIndex = uniqueName ? header.indexOf(uniqueName) : -1;
  if (uniqueName && keyIndex === -1 && !rules.includes(uniqueName)) add(1, 'Missing unique column', uniqueName);
  data.forEach((cells, index) => {
    const record = index + 2;
    if (cells.length !== header.length) {
      add(record, 'Column count mismatch', cells.length + ' values, expected ' + header.length);
      return;
    }
    for (const [name, position] of positions) if (position >= 0 && !cells[position].trim()) add(record, 'Blank required value', name);
    if (keyIndex >= 0) {
      const key = cells[keyIndex].trim();
      if (!key && !rules.includes(uniqueName)) add(record, 'Blank unique value', uniqueName);
      if (key && keys.has(key)) add(record, 'Repeated value', uniqueName + ' also appears in record ' + keys.get(key));
      else if (key) keys.set(key, record);
    }
  });
  return {
    summary: rows.length ? rows.length + ' ' + (rows.length === 1 ? 'finding' : 'findings') + ' across ' + data.length + ' data records.' : 'No findings across ' + data.length + ' data records.',
    note: 'Record numbers count CSV records, including the header. A quoted multiline field remains one record.',
    columns: ['Record', 'Finding', 'Detail'], rows
  };
}

export const app = {
  slug: 'intake-grid', title: 'Intake Grid', theme: 'green', action: 'Check CSV',
  description: 'Preflight a CSV import for missing headers, blank required fields, and repeated identifiers.',
  fields: [
    { id: 'input', label: 'CSV to check', kind: 'area', file: '.csv,.txt', rows: 7 },
    { id: 'required', label: 'Required columns', help: 'Enter exact names, separated by commas.' },
    { id: 'unique', label: 'Unique column', help: 'Optional. Repeated IDs are flagged.' }
  ],
  sample: { input: 'account,location,team\n004,Boston,Field\n005,,Office\n004,Detroit,Field', required: 'account,location', unique: 'account' },
  solve
};
