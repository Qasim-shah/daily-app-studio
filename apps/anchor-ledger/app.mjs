export function solve({ markup }) {
  if (!markup.trim()) throw new Error('Paste HTML or choose an HTML file.');
  const fragment = document.createElement('template');
  fragment.innerHTML = markup;
  const targets = new Map();
  for (const node of fragment.content.querySelectorAll('[id], a[name]')) {
    const values = [node.getAttribute('id'), node.matches('a') ? node.getAttribute('name') : null];
    for (const name of new Set(values.filter(Boolean))) targets.set(name, (targets.get(name) ?? 0) + 1);
  }
  const rows = [];
  let checked = 0;
  let missing = 0;
  for (const link of fragment.content.querySelectorAll('a[href], area[href]')) {
    const href = link.getAttribute('href').trim();
    if (!href.startsWith('#') || href.length === 1) continue;
    checked++;
    let id = href.slice(1);
    try { id = decodeURIComponent(id); }
    catch {
      rows.push([href, link.textContent.trim(), 'Invalid fragment encoding']);
      continue;
    }
    if (!targets.has(id) && id.toLowerCase() !== 'top' && !id.startsWith(':~:')) {
      missing++;
      rows.push([href, link.textContent.trim(), 'Missing fragment']);
    } else if ((targets.get(id) ?? 0) > 1) rows.push([href, link.textContent.trim(), 'Multiple matching anchors']);
  }
  for (const [id, count] of targets) if (count > 1) rows.push([id, count + ' targets', 'Duplicate target']);
  return {
    summary: missing + ' missing ' + (missing === 1 ? 'target' : 'targets') + ' across ' + checked + ' fragment ' + (checked === 1 ? 'link' : 'links') + '.',
    note: 'Checks fragment-only links in the supplied HTML. Content added by scripts and links to other documents are outside this check.',
    columns: ['Fragment or target', 'Link text or count', 'Finding'], rows
  };
}
export const app = {
  slug: 'anchor-ledger', title: 'Anchor Ledger', theme: 'berry', action: 'Check fragment links',
  description: 'Catch missing and duplicate targets in same-page links before publishing an HTML document.',
  fields: [{ id: 'markup', label: 'HTML document', kind: 'area', file: '.html,.htm,.txt', rows: 9 }],
  sample: { markup: '<a href="#overview">Overview</a>\n<a href="#missing">Missing section</a>\n<a href="#faq">Questions</a>\n<h2 id="overview">Overview</h2>\n<h2 id="faq">FAQ</h2>\n<h2 id="faq">More questions</h2>' },
  solve
};
