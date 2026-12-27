import { json, isObject, pointer } from './common.mjs';

function kind(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value === 'number' && Number.isInteger(value)) return 'integer';
  return typeof value;
}

export function solve({ input, path = '', view = 'all' }) {
  const docs = json(input, 'Input');
  if (!Array.isArray(docs) || !docs.length || docs.length > 3000 || docs.some(row => !isObject(row))) {
    throw new Error('Provide an array with 1 to 3,000 JSON objects.');
  }
  const fields = new Map();
  const observed = new Map();
  function visit(value, parts, record) {
    if (parts.length > 24) throw new Error('Use documents with up to 24 nested object levels.');
    const id = pointer(parts);
    if (!fields.has(id)) fields.set(id, { present: 0, types: new Map() });
    if (fields.size > 2000) throw new Error('This input exceeds 2,000 unique field paths.');
    const field = fields.get(id);
    const type = kind(value);
    field.present++;
    field.types.set(type, (field.types.get(type) || 0) + 1);
    if (id === path) observed.set(record, type);
    if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) visit(child, [...parts, key], record);
    }
  }
  docs.forEach((doc, i) => {
    for (const [key, value] of Object.entries(doc)) visit(value, [key], i + 1);
  });

  if (view === 'records') {
    if (!fields.has(path)) throw new Error('Copy an exact path from All fields, including its leading slash.');
    const types = fields.get(path).types;
    const rows = docs.map((_, i) => {
      const type = observed.get(i + 1);
      return [i + 1, type ?? 'missing', type ? types.get(type) : docs.length - observed.size];
    });
    return {
      summary: path + ' · ' + observed.size + ' of ' + docs.length + ' records include this field',
      plan: {
        facts: [['Missing', docs.length - observed.size], ['Explicit null', types.get('null') || 0], ['Types', types.size]],
        gauge: ['Field coverage · ' + observed.size + ' of ' + docs.length, observed.size, docs.length],
        advice: 'Search for missing or a type to isolate the record numbers. A missing parent also leaves this field absent.'
      },
      note: 'Record 1 is the first object. The last column counts records in the same category. Values stay out of the report.',
      columns: ['Record', 'Observed type', 'Records of this kind'], rows
    };
  }

  let missing = 0, mixed = 0, nullable = 0;
  const rows = [];
  for (const [id, field] of fields) {
    const absent = docs.length - field.present;
    const nulls = field.types.get('null') || 0;
    if (absent) missing++;
    if (field.types.size > 1) mixed++;
    if (nulls) nullable++;
    if (view === 'issues' && !absent && !nulls && field.types.size === 1) continue;
    rows.push([id, field.present, absent, [...field.types.keys()].sort().join(', ')]);
  }
  return {
    summary: docs.length + ' records · ' + fields.size + ' field paths',
    plan: {
      facts: [['Paths with gaps', missing], ['Mixed types', mixed], ['Paths with nulls', nullable]],
      advice: !fields.size ? 'The objects have no fields.' : !rows.length ? 'Every field is present with one non-null type.'
        : 'Choose Records by path and paste a field path to locate missing fields and compare types.'
    },
    note: 'Paths use JSON Pointer notation. Arrays count as single values. Null counts as present.',
    columns: ['Path', 'Present', 'Missing', 'Observed types'], rows
  };
}

export const app = {
  slug: 'shape-review', title: 'Shape Review', theme: 'ink', action: 'Review JSON shape',
  description: 'Find missing fields and mixed types in JSON, then trace one field across every record.',
  fields: [
    { id: 'input', label: 'JSON records', kind: 'area', file: '.json,.txt', help: 'Use an array of objects.' },
    { id: 'view', label: 'Report', wide: true, initial: 'all', options: [
      ['all', 'All fields'], ['issues', 'Missing, null or mixed'], ['records', 'Records by path']
    ] },
    { id: 'path', label: 'Path for record report', wide: true, help: 'Copy a path from All fields, such as /meta/size.' }
  ],
  sample: {
    input: '[{"name":"Blue","meta":{"size":4},"ready":true},{"name":"Green","meta":{"size":"small"}},{"name":"Rose","meta":null,"ready":false}]',
    path: '/meta/size'
  },
  solve
};
