export function solve({ markup, report }) {
  if (!markup.trim()) throw new Error('Paste HTML or choose a file.');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const headings = [...template.content.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')]
    .filter(node => !node.closest('[hidden],[aria-hidden="true"],[inert]'));
  const rows = [];
  let previous = 0;
  let findings = 0;
  const ids = new Map();
  for (const el of template.content.querySelectorAll('[id]')) ids.set(el.id,ids.has(el.id) ? null : el);
  const outline = [];
  const parents = [];
  if (!headings.length) return {summary:'No headings found in the supplied markup.',rows:[],
    plan:{facts:[['Headings',0]],advice:'Use headings to identify the page and its main sections.'}};
  for (const [index, node] of headings.entries()) {
    const native = /^H[1-6]$/.test(node.tagName);
    const level = native ? Number(node.tagName.slice(1)) : Number(node.getAttribute('aria-level'));
    const refs = node.getAttribute('aria-labelledby')?.match(/\S+/g) ?? [];
    const linked = refs.map(id=>ids.get(id)?.textContent.trim()).filter(Boolean).join(' ');
    const label = linked || (node.getAttribute('aria-label') ?? node.textContent).trim().replace(/\s+/g, ' ');
    const flags = [];
    if (refs.some(id=>!ids.get(id))) flags.push('Unresolved heading reference');
    while (parents.length && parents.at(-1).level >= level) parents.pop();
    const parent = parents.at(-1);
    const recommended = previous ? Math.min(6,previous+1) : 1;
    if (!Number.isInteger(level) || level < 1 || level > 6) flags.push('Check heading level');
    else {
      if (previous && level > previous + 1) flags.push('Rank jump H' + previous + ' → H' + level);
      previous = level;
    }
    if (!label) flags.push('Empty heading');
    const action = !label ? 'Supply a heading name.' : flags.includes('Unresolved heading reference') ? 'Check the referenced IDs.' :
      !Number.isInteger(level) || level < 1 || level > recommended ? 'Consider H'+recommended+' for this section.' : 'Verify section nesting.';
    outline.push([index+1,label || '(empty)',parent?.label || 'Document root',level || '—',action]);
    if (Number.isInteger(level) && level>=1 && level<=6) parents.push({level,label:label || '(empty heading)'});
    if (flags.length) findings++;
    rows.push([index + 1, level || 'Unspecified', label, flags.join(' · ') || '—']);
  }
  const plan = {
    facts:[['Headings',rows.length],['Top level',rows.filter(r=>r[1]===1).length],['Flagged',findings]],
    advice:'Check section parents before changing ranks. Suggested ranks depend on the preceding heading.'
  };
  if (report === 'actions') return {plan,summary:'Section hierarchy',
    columns:['Position','Heading','Parent section','Rank','Next step'],rows:outline};
  return {
    plan,
    summary: headings.length + ' headings reviewed · ' + findings + (findings === 1 ? ' finding' : ' findings'),
    note: 'The outline uses the supplied markup. Review dynamic headings and computed visibility in the rendered page.',
    columns:['Position','Level','Heading','Review'], rows
  };
}

export const app = { ...{
  "slug": "outline-check",
  "title": "Outline Check",
  "theme": "berry",
  "action": "Review headings",
  "description": "Inspect the heading structure of finished HTML before handing over a page.",
  "fields": [
    {
      "id": "markup",
      "label": "HTML document",
      "kind": "area",
      "file": ".html,.htm,.txt"
    }
  ],
  "sample": {
    "markup": "<main><h1>Workshop</h1><h3>Materials</h3><section hidden><h2>Old copy</h2></section><h2>Schedule</h2></main>"
  }
}, solve };
