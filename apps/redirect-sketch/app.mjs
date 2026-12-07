import { csvRows } from './common.mjs';

function route(value) {
  const path = value?.trim();
  if (!path || !/^\/(?!\/)/.test(path) || /[?#\\\s]/.test(path) || path.split('/').some(part => part === '.' || part === '..')) {
    throw new Error('Use exact site paths such as /help/ without a domain, query, or fragment.');
  }
  return path;
}
export function solve({rules, targets}) {
  const parsed = csvRows(rules);
  if (parsed.length > 2000) throw new Error('Use up to 2,000 redirect pairs.');
  const redirects = new Map();
  for (const [old, next, ...more] of parsed) {
    const from = route(old);
    if (more.length || redirects.has(from)) throw new Error('Each source must appear once. Check ' + from + '.');
    redirects.set(from,route(next));
  }
  const terminal = new Set(targets.split(/\r?\n/).filter(s => s.trim()).map(route));
  const rows = [];
  for (const from of redirects.keys()) {
    const seen = new Set([from]);
    const trail = [from];
    let cursor = from;
    let advice = '';
    while (redirects.has(cursor)) {
      cursor = redirects.get(cursor);
      trail.push(cursor);
      if (seen.has(cursor)) { advice = 'Redirect cycle'; break; }
      if (trail.length > 100) { advice = 'More than 99 hops'; break; }
      seen.add(cursor);
    }
    if (!advice && terminal.size && !terminal.has(cursor)) advice = 'Unknown final path';
    if (!advice && trail.length > 2) advice = 'Multiple hops';
    rows.push([from, trail.join(' → '), advice || 'Direct']);
  }
  return { summary:rows.length + ' routes traced · ' + rows.filter(row => row[2] !== 'Direct').length + ' need review',
    note:'Paths match exactly, including case and trailing slashes.', columns:['Source','Path trace','Review'], rows };
}

export const app = { ...{
  "slug": "redirect-sketch",
  "title": "Redirect Sketch",
  "theme": "blue",
  "action": "Trace routes",
  "description": "Review a planned set of redirects for cycles, multiple hops, and destinations outside your route list.",
  "fields": [
    {
      "id": "rules",
      "label": "Redirect pairs",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One old path and new path per line, separated by a comma."
    },
    {
      "id": "targets",
      "label": "Known final paths",
      "kind": "area",
      "file": ".txt",
      "help": "Optional. One current path per line."
    }
  ],
  "sample": {
    "rules": "/old,/mid\n/mid,/new\n/loop-a,/loop-b\n/loop-b,/loop-a",
    "targets": "/new"
  },
  "layout": "wide"
}, solve };
