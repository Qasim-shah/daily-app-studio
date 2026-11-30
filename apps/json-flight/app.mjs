import { csv, isObject, pointer } from './common.mjs';

function atPointer(root, path) {
  if (!path) return root;
  if (!path.startsWith('/') || /~(?![01])/.test(path)) throw new Error('Enter a JSON Pointer such as /results/items.');
  let value = root;
  for (const token of path.slice(1).split('/')) {
    const key = token.replace(/~1/g, '/').replace(/~0/g, '~');
    if (value === null || typeof value !== 'object' || !Object.hasOwn(value, key) || (Array.isArray(value) && !/^(0|[1-9]\d*)$/.test(key))) {
      throw new Error('No value found at ' + path + '.');
    }
    value = value[key];
  }
  return value;
}

export function solve({ input, path }) {
  let parsed;
  try {
    parsed = JSON.parse(input, (key, value) => {
      if (typeof value === 'number' && (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
        throw new RangeError('A number exceeds safe integer precision. Quote it to preserve it as text.');
      }
      return value;
    });
  } catch (error) {
    if (error instanceof RangeError) throw error;
    throw new Error('Document is not valid JSON.');
  }
  const records = atPointer(parsed, path.trim());
  if (!Array.isArray(records) || !records.length || records.some(record => !isObject(record))) throw new Error('Choose a nonempty array of JSON objects.');
  if (records.length > 5000) throw new Error('Use up to 5,000 records.');
  const columns = new Set();
  const flattened = records.map(record => {
    const row = new Map();
    function visit(value, parts) {
      if (parts.length > 24) throw new Error('Use objects with at most 24 levels of nesting.');
      if (isObject(value) && Object.keys(value).length) {
        for (const [key, child] of Object.entries(value)) visit(child, [...parts, key]);
      } else if (parts.length) {
        const id = pointer(parts);
        columns.add(id);
        if (columns.size > 100) throw new Error('This input contains more than 100 output columns.');
        row.set(id, value === null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value));
      }
    }
    visit(record, []);
    return row;
  });
  if (!columns.size) throw new Error('The objects contain no fields to export.');
  const header = [...columns];
  const rows = flattened.map(row => header.map(key => row.get(key) ?? ''));
  return {
    summary: rows.length + ' ' + (rows.length === 1 ? 'record' : 'records') + ' × ' + header.length + ' ' + (header.length === 1 ? 'column' : 'columns') + '.',
    note: 'Nested objects become JSON Pointer columns. Array values remain JSON in a single cell.',
    columns: header, rows, artifact: { extension: 'csv', type: 'text/csv;charset=utf-8', body: csv([header, ...rows]) }
  };
}

export const app = {
  slug: 'json-flight', title: 'JSON Flight', theme: 'ink', action: 'Flatten to CSV',
  description: 'Select a record array inside a JSON document and flatten nested fields into a CSV.',
  fields: [
    { id: 'input', label: 'JSON document', kind: 'area', file: '.json,.txt', rows: 7 },
    { id: 'path', label: 'Array path', help: 'Leave blank for a top-level array. For nested data, use a JSON Pointer such as /results/items.', wide: true }
  ],
  sample: { input: '{"items":[{"id":"004","address":{"city":"Detroit"},"roles":["field"]},{"id":"005","address":{"city":"Boston"},"roles":[]}] }', path: '/items' },
  solve
};
