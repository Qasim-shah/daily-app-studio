import { isObject, json, pointer } from './common.mjs';

function dictionary(input, label) {
  const root = json(input, label);
  if (!isObject(root)) throw new Error(label + ' must be a JSON object.');
  const strings = new Map();
  function visit(value, path) {
    if (path.length > 24) throw new Error(label + ' exceeds 24 levels of nesting.');
    if (isObject(value)) {
      for (const [key, child] of Object.entries(value)) visit(child, [...path, key]);
    } else {
      if (typeof value !== 'string') throw new Error(label + ' must have string values. Check ' + pointer(path) + '.');
      strings.set(pointer(path), value);
    }
  }
  visit(root, []);
  return strings;
}

function tokens(value) {
  return [...value.matchAll(/\{\{([A-Za-z_][\w.-]*)\}\}|\{([A-Za-z_][\w.-]*)\}|%%|%(?:(\d+)\$)?([sdf])/g)]
    .filter(match => match[0] !== '%%')
    .map(match => match[0]).sort();
}

export function solve({ reference, translation }) {
  const base = dictionary(reference, 'Reference');
  const target = dictionary(translation, 'Translation');
  const rows = [];
  for (const [path, text] of base) {
    if (!target.has(path)) {
      rows.push([path, 'Missing key', 'Add a matching translation.']);
      continue;
    }
    const localized = target.get(path);
    if (text.trim() && !localized.trim()) rows.push([path, 'Blank translation', 'Add a nonempty value.']);
    const expected = tokens(text);
    const actual = tokens(localized);
    if (JSON.stringify(expected) !== JSON.stringify(actual)) rows.push([path, 'Placeholder mismatch', 'Expected ' + (expected.join(', ') || 'none') + '. Found ' + (actual.join(', ') || 'none') + '.']);
  }
  for (const path of target.keys()) if (!base.has(path)) rows.push([path, 'Extra key', 'Absent from the reference dictionary.']);
  return {
    summary: rows.length ? rows.length + ' translation ' + (rows.length === 1 ? 'finding' : 'findings') + '.' : 'The translation matches the reference keys and placeholders.',
    note: 'Supports nested string dictionaries, named braces, and simple printf placeholders. Review ICU expressions separately.',
    columns: ['JSON path', 'Finding', 'Detail'], rows
  };
}
export const app = {
  slug: 'locale-gate', title: 'Locale Gate', theme: 'plum', layout: 'wide', action: 'Audit translation',
  description: 'Find missing keys and placeholder drift before shipping a translated interface.',
  fields: [
    { id: 'reference', label: 'Reference dictionary', kind: 'area', file: '.json,.txt' },
    { id: 'translation', label: 'Translation dictionary', kind: 'area', file: '.json,.txt' }
  ],
  sample: { reference: '{"home":{"hello":"Hello, {{name}}","open":"Open %s"}}', translation: '{"home":{"hello":"Bonjour, {{nom}}","about":"À propos"}}' },
  solve
};
