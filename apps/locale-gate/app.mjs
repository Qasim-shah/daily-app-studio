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

export function solve({ reference, translation, report = "findings" }) {
  const base = dictionary(reference, 'Reference');
  const target = dictionary(translation, 'Translation');
  const rows = [], fixes = [];
  let missing = 0, blanks = 0;
  function difference(a, b) {
    const counts = new Map();
    for (const value of b) counts.set(value, (counts.get(value) || 0) + 1);
    return a.filter(value => {
      if (!counts.get(value)) return true;
      counts.set(value, counts.get(value) - 1);
      return false;
    });
  }
  for (const [path, text] of base) {
    if (!target.has(path)) {
      missing++;
      fixes.push([path, 'Add key', tokens(text).join(' · ') || '—', '—']);
      rows.push([path, 'Missing key', 'Add a matching translation.']);
      continue;
    }
    const localized = target.get(path);
    if (text.trim() && !localized.trim()) rows.push([path, 'Blank translation', 'Add a nonempty value.']);
    if (text.trim() && !localized.trim()) blanks++;
    const expected = tokens(text);
    const actual = tokens(localized);
    const add = difference(expected, actual), remove = difference(actual, expected);
    if ((text.trim() && !localized.trim()) || add.length || remove.length) {
      fixes.push([path, !localized.trim() ? 'Fill blank' : 'Repair tokens', add.join(' · ') || '—', remove.join(' · ') || '—']);
    }
    if (JSON.stringify(expected) !== JSON.stringify(actual)) rows.push([path, 'Placeholder mismatch', 'Expected ' + (expected.join(', ') || 'none') + '. Found ' + (actual.join(', ') || 'none') + '.']);
  }
  for (const path of target.keys()) if (!base.has(path)) rows.push([path, 'Extra key', 'Absent from the reference dictionary.']);
  for (const path of target.keys()) if (!base.has(path)) fixes.push([path, 'Review extra key', '—', '—']);
  const plan = {
    facts: [['Missing keys', missing], ['Blank translations', blanks], ['Affected paths', fixes.length]],
    advice: fixes.length ? 'Use the repair list for one row per path. Repeated placeholders are counted individually.'
      : 'Key and token checks passed. Review the language and any ICU expressions separately.'
  };
  if (report === 'fixes') return {
    plan, summary: fixes.length + (fixes.length === 1 ? ' path to review' : ' paths to review'),
    note: 'Compare named braces and simple printf placeholders. Review order and ICU syntax manually.',
    columns: ['JSON path','Action','Tokens to add','Tokens to remove'], rows: fixes
  };
  return {
    plan,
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
    { id: 'translation', label: 'Translation dictionary', kind: 'area', file: '.json,.txt' },
    {id:'report',label:'Report',initial:'findings',wide:true,options:[['findings','All findings'],['fixes','Repair list by path']]}
  ],
  sample: { reference: '{"home":{"hello":"Hello, {{name}}","open":"Open %s"}}', translation: '{"home":{"hello":"Bonjour, {{nom}}","about":"À propos"}}' },
  solve
};
