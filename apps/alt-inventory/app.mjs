export function solve({ markup, filter, report }) {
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
  const issues = [];
  const descriptions = new Map();
  for (const [num,src,alt,status] of findings) {
    if (status === 'Hidden in markup') continue;
    const image = images[num-1];
    const control = image.closest('a[href], button');
    const key = alt.trim().toLowerCase().replace(/\s+/g,' ');
    const context = control ? control.localName === 'a' ? 'Link' : 'Button' : 'Image';
    if (!key) {
      const standalone = control && !control.textContent.trim() && !control.getAttribute('aria-label')?.trim() && !control.getAttribute('aria-labelledby');
      issues.push([num,src,context,status,standalone ? 'Check that the control has a name describing its action.' :
        image.hasAttribute('alt') ? 'Confirm this is decorative or redundant.' : 'Add an appropriate alt attribute.']);
    } else {
      if (!descriptions.has(key)) descriptions.set(key,new Set());
      descriptions.get(key).add(src);
      if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(key) || /^(photo|image|picture|graphic)$/.test(key)) {
        issues.push([num,src,context,alt,'Replace generic or filename text with its purpose.']);
      }
    }
  }
  for (const [num,src,alt,status] of findings) {
    if (status === 'Alt text present' && descriptions.get(alt.trim().toLowerCase().replace(/\s+/g,' '))?.size > 1) {
      issues.push([num,src,'Repeated description',alt,'Compare different sources using this description.']);
    }
  }
  const plan = {
    facts:[['Images',images.length],['Missing alt',findings.filter(r=>r[3].startsWith('Missing')).length],['Review tasks',issues.length]],
    advice:issues.length ? 'Check each image in context. A decorative image may need an empty alt attribute.' : 'No obvious text issues found. Check meaning in the rendered page.'
  };
  if (report === 'actions') return {plan,summary:'Image description review',
    columns:['Image','Source','Context','Current text or issue','Next step'],rows:issues};
  return {
    plan,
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
