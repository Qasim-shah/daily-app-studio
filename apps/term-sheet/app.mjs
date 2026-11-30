import { csvRows } from './common.mjs';

export function solve({ input, rules, mode }) {
  if (!input.trim() || input.length > 150000) throw new Error('Enter between 1 and 150,000 characters of draft text.');
  const pairs = csvRows(rules);
  if (pairs.length > 50) throw new Error('Use up to 50 terminology rules.');
  const names = new Set();
  const expressions = pairs.map(([old, recommended, ...other]) => {
    const variant = old.trim();
    const preferred = recommended?.trim();
    const key = mode === 'exact' ? variant : variant.toLowerCase();
    if (!variant || variant.length > 120 || !preferred || other.length || names.has(key)) throw new Error('Each rule needs a unique variant and a preferred term.');
    names.add(key);
    const escaped = variant.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');
    return { expression: new RegExp('(?<![\\p{L}\\p{N}_])' + escaped + '(?![\\p{L}\\p{N}_])', mode === 'exact' ? 'gu' : 'giu'), preferred };
  });
  const rows = [];
  const lines = input.split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    for (const { expression, preferred } of expressions) {
      for (const match of line.matchAll(expression)) {
        if (rows.length >= 5000) throw new Error('This draft exceeds 5,000 matches. Review it in sections.');
        const column = [...line.slice(0, match.index)].length + 1;
        rows.push([index + 1, column, match[0], preferred]);
      }
    }
  }
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {
    summary: rows.length + ' terminology ' + (rows.length === 1 ? 'match' : 'matches') + ' in ' + lines.length + ' ' + (lines.length === 1 ? 'line' : 'lines') + '.',
    note: 'Matches use whole terms or phrases. The report gives positions for editorial review.',
    columns: ['Line', 'Column', 'Found', 'Preferred'], rows
  };
}
export const app = {
  slug: 'term-sheet', title: 'Term Sheet', theme: 'plum', layout: 'wide', action: 'Review terminology',
  description: 'Check a draft against your team’s preferred terminology before a client handoff.',
  fields: [
    { id: 'input', label: 'Draft text', kind: 'area', file: '.txt,.md' },
    { id: 'rules', label: 'Terminology rules', kind: 'area', file: '.csv,.txt', help: 'One variant and preferred term per line, separated by a comma.' },
    { id: 'mode', label: 'Letter case', initial: 'ignore', options: [['ignore', 'Ignore case'], ['exact', 'Match exact case']] }
  ],
  sample: { input: 'Click Log-in to open the workspace.\nYour E-mail is your account ID. Emailing Support is optional.', rules: 'log-in,sign in\ne-mail,email', mode: 'ignore' },
  solve
};
