export function solve({ markup }) {
  if (!markup.trim()) throw new Error('Paste HTML or choose a file.');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const headings = [...template.content.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')]
    .filter(node => !node.closest('[hidden],[aria-hidden="true"],[inert]'));
  const rows = [];
  let previous = 0;
  let findings = 0;
  if (!headings.length) return {summary:'No headings found in the supplied markup.'};
  for (const [index, node] of headings.entries()) {
    const native = /^H[1-6]$/.test(node.tagName);
    const level = native ? Number(node.tagName.slice(1)) : Number(node.getAttribute('aria-level'));
    const label = (node.getAttribute('aria-label') ?? node.textContent).trim().replace(/\s+/g, ' ');
    const flags = [];
    if (!Number.isInteger(level) || level < 1 || level > 6) flags.push('Check heading level');
    else {
      if (previous && level > previous + 1) flags.push('Rank jump H' + previous + ' → H' + level);
      previous = level;
    }
    if (!label && !node.hasAttribute('aria-labelledby')) flags.push('Empty heading');
    if (flags.length) findings++;
    rows.push([index + 1, level || 'Unspecified', label, flags.join(' · ') || '—']);
  }
  return {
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
