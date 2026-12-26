import { escapeHtml } from './common.mjs';

function exportNodes(nodes, open) {
  return '<ul>' + nodes.map(node => {
    const label = escapeHtml(node.label);
    return '<li>' + (node.children.length
      ? (open ? '<details open>' : '<details>') + '<summary>' + label + '</summary>' + exportNodes(node.children, open) + '</details>'
      : label) + '</li>';
  }).join('') + '</ul>';
}

export function solve({ title, outline, expanded = 'no' }) {
  if (!['yes', 'no'].includes(expanded)) throw new Error('Choose an export layout.');
  const heading = title.trim() || 'Outline';
  if (heading.length > 120) throw new Error('Use an outline title up to 120 characters.');
  const source = outline.split(/\r\n|\r|\n/).map((line, index) => ({ line, number: index + 1 }))
    .filter(({ line }) => line.trim());
  if (!source.length || source.length > 300) throw new Error('Enter 1 to 300 nonblank outline lines.');
  const tree = [];
  const levels = [tree];
  let depth = 0;
  for (const { line, number } of source) {
    const indent = line.match(/^[ \t]*/)[0];
    if (!/^(?: {2})*$|^\t+$/.test(indent)) throw new Error('Use two spaces or one tab per level on line ' + number + '.');
    const level = indent.startsWith('\t') ? indent.length : indent.length / 2;
    if (level >= levels.length || level > 7) throw new Error('Unexpected indentation on line ' + number + '.');
    const label = line.trim().replace(/^[-*+]\s+/, '');
    if (!label || label.length > 240) throw new Error('Use 1 to 240 characters for the item on line ' + number + '.');
    const node = { label, children: [] };
    levels[level].push(node);
    levels.length = level + 1;
    levels.push(node.children);
    depth = Math.max(depth, level + 1);
  }
  const safeTitle = escapeHtml(heading);
  const page = '<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>' + safeTitle + '</title><style>body{background:#eef2f7;color:#203049;font:1rem/1.6 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem}' +
    'main{background:#fff;border:1px solid #a6b6c9;padding:1.25rem;border-radius:.6rem;overflow-wrap:anywhere}' +
    'ul{padding-left:1.1rem;list-style:none}li{margin:.35rem 0;border-left:1px solid #a6b6c9;padding-left:.6rem}' +
    'summary{cursor:pointer;font-weight:650}summary:focus-visible{outline:2px solid #174f87;outline-offset:2px}</style>' +
    '<main><h1>' + safeTitle + '</h1>' + exportNodes(tree, expanded==='yes') + '</main></html>\n';
  return {
    summary: source.length + (source.length === 1 ? ' item · ' : ' items · ') + depth + (depth === 1 ? ' level' : ' levels'),
    note: 'Search shows matching items with their ancestors. The HTML file includes the full outline, initially ' + (expanded==='yes' ? 'expanded.' : 'collapsed.'),
    outline: tree,
    artifact: { extension: 'html', body: page, type: 'text/html;charset=utf-8' }
  };
}

export const app = {
  slug: 'outline-map', title: 'Outline Map', theme: 'blue', action: 'Build outline',
  description: 'Turn indented notes into a collapsible outline and share it as a standalone HTML file.',
  fields: [
    { id: 'title', label: 'Export title (optional)', wide: true },
    { id: 'outline', label: 'Indented notes', kind: 'area', rows: 10, file: '.txt',
      help: 'Use one item per line. Indent each level with two spaces or one tab, up to eight levels.' },
    { id: 'expanded', label: 'Open downloaded outline', initial: 'no', wide: true, options: [['no', 'Collapsed'], ['yes', 'Fully expanded']] }
  ],
  sample: { expanded: 'no', title: 'Design handoff', outline: 'Project setup\n  Meeting notes\n    Final dimensions\n    Export naming\n  Handoff checklist\nDelivery\n  Confirm recipients' },
  solve
};
