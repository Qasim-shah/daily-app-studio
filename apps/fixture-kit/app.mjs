import { csvRows } from './common.mjs';
const day = 86_400_000;

function generator(text) {
  let state = 2166136261;
  for (let i = 0; i < text.length; i++) state = Math.imul(state ^ text.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

export function solve({ schema, seed, date, size }) {
  if (!schema.trim()) throw new Error('Enter at least one field and type.');
  if (!seed.trim() || seed.length > 120) throw new Error('Use a seed of 1 to 120 characters.');
  const count = Number(size);
  if (!Number.isInteger(count) || count < 1 || count > 1000) throw new Error('Generate between 1 and 1,000 records.');
  const anchor = Date.parse(date + 'T00:00:00Z');
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(anchor) || new Date(anchor).toISOString().slice(0, 10) !== date) throw new Error('Enter a valid anchor date.');
  const random = generator(seed);
  const types = {
    id: (_, index) => 'fixture-' + String(index + 1).padStart(4, '0'),
    integer: () => Math.floor(random() * 101),
    boolean: () => random() < 0.5,
    date: () => new Date(anchor - Math.floor(random() * 91) * day).toISOString().slice(0, 10),
    text: () => 'Sample ' + Math.floor(random() * 100000).toString(36).toUpperCase(),
    enum: choices => choices[Math.floor(random() * choices.length)]
  };
  const fields = csvRows(schema);
  const seen = new Set();
  if (fields.length > 30) throw new Error('Use up to 30 fields.');
  for (const row of fields) {
    const [name, type, choices = ''] = row;
    if (row.length < 2 || row.length > 3 || !/^[A-Za-z_][\w-]*$/.test(name.trim()) || !Object.hasOwn(types, type.trim()) || seen.has(name.trim())) throw new Error('Use unique field names and supported types. Check ' + (name || 'the blank field') + '.');
    if (type.trim() === 'enum' && choices.split('|').some(value => !value.trim())) throw new Error('List nonempty enum choices separated by pipes for ' + name + '.');
    seen.add(name.trim());
  }
  const records = Array.from({ length: count }, (_, index) => Object.fromEntries(fields.map(([name, type, choices = '']) => [
    name.trim(), types[type.trim()](choices.split('|').map(cap => cap.trim()), index)
  ])));
  const body = JSON.stringify(records, null, 2) + '\n';
  return {
    summary: 'Generated ' + count + ' reproducible ' + (count === 1 ? 'record' : 'records') + '.',
    note: 'The same schema, seed, anchor date, and record count produce identical JSON.',
    columns: fields.map(([key])=>key.trim()),
    rows: records.map(record=>fields.map(([key])=>record[key.trim()])),
    preview: body, artifact: { extension: 'json', body, type: 'application/json' }
  };
}

export const app = {
  slug: 'fixture-kit', title: 'Fixture Kit', theme: 'plum', action: 'Generate fixtures',
  description: 'Create repeatable JSON test records with a seed, a simple schema, and a fixed date.',
  fields: [
    { id: 'schema', label: 'Field schema', kind: 'area', help: 'One name,type per line. Types are id, integer, boolean, date, text, and enum. List enum choices in a third column, separated by |.' },
    { id: 'seed', label: 'Seed', initial: 'qa-01' },
    { id: 'date', label: 'Anchor date', kind: 'date' },
    { id: 'size', label: 'Record count', kind: 'number', initial: '10' }
  ],
  sample: { schema: 'id,id\nquantity,integer\nshipped,boolean\nsubmitted,date\nchannel,enum,web|phone|store', seed: 'demo-42', date: '2026-11-30', size: '4' },
  solve
};
