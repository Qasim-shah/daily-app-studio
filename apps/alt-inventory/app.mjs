export function solve({ markup, filter }) {
  if (!markup.trim()) throw new Error('Paste HTML or open an HTML document.');
  const template = document.createElement('template');
  template.innerHTML = markup;
  const images = [...template.content.querySelectorAll('img')];
  const findings = images.map((image, index) => {
    const alt = image.getAttribute('alt');
    const hidden = Boolean(image.closest('[hidden], [aria-hidden="true"]'));
    const status = hidden ? 'Hidden in markup' : alt === null ? 'Missing alt attribute' : !alt.trim() ? 'Empty alt · review purpose' : 'Alt text present';
    return [index + 1, image.getAttribute('src') || image.getAttribute('srcset') || '(source absent)', alt ?? '', status];
  });
  const review = row => row[3].startsWith('Missing') || row[3].startsWith('Empty');
  const needingReview = findings.filter(review);
  return {
    summary: needingReview.length + ' of ' + images.length + ' images need review.',
    note: 'Empty alt can be correct for decorative images. Review descriptions in context.',
    columns: ['Image', 'Source', 'Alt text', 'Assessment'],
    rows: filter === 'all' ? findings : needingReview
  };
}
export const app = {
  slug: 'alt-inventory', title: 'Alt Inventory', theme: 'berry', action: 'Inventory image text',
  description: 'Make a review list of missing and empty image descriptions in a supplied HTML page.',
  fields: [
    { id: 'markup', label: 'HTML document', kind: 'area', file: '.html,.htm,.txt', rows: 8 },
    { id: 'filter', label: 'Result filter', initial: 'all', options: [['all', 'All images'], ['review', 'Needs review']] }
  ],
  sample: { markup: '<img src="poster.png">\n<img src="rule.png" alt="">\n<img src="map.png" alt="Floor plan of the museum">\n<div hidden><img src="old.png"></div>', filter: 'all' },
  solve
};
