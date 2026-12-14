function resolvePath(base, path) {
  const parts = path.startsWith('/') ? [] : base.split('/').filter(Boolean);
  for (const part of path.split('/')) {
    if (part === '..') {
      if (!parts.length) return null;
      parts.pop();
    } else if (part && part !== '.') {
      parts.push(part);
    }
  }
  return parts.join('/');
}

function relative(from, to) {
  const parts = from ? from.split('/') : [];
  const target = to.split('/');
  let common = 0;
  while (common < parts.length && common < target.length && parts[common] === target[common]) common++;
  const result = [...Array(parts.length - common).fill('..'), ...target.slice(common).map(encodeURIComponent)].join('/');
  return result.startsWith('../') ? result : './' + result;
}

const lines = input => input.split(/\r\n|\r|\n/).map(value => value.trim()).filter(Boolean);
const parent = path => path.split('/').slice(0,-1).join('/');

export function solve({ oldPath, newPath, destinations, inventory }) {
  const plainPath = path => {
    const trimmed = path.trim();
    if (!trimmed || /[\\?#]/.test(trimmed)) return null;
    return resolvePath('',trimmed);
  };
  const original = plainPath(oldPath);
  const moved = plainPath(newPath);
  if (!original || !moved || original === moved) throw new Error('Enter different old and new paths inside the document root.');
  const files = new Set(lines(inventory).map(plainPath));
  if (files.has(null) || files.has('') || files.size > 8000) throw new Error('List up to 8,000 valid root-relative files.');
  if (!files.has(original)) throw new Error('Include the current document path in the file inventory.');
  if (files.has(moved)) throw new Error('The new path already exists in the file inventory.');

  const proposed = new Set(files);
  proposed.delete(original);
  proposed.add(moved);
  const input = lines(destinations);
  if (!input.length || input.length > 1000) throw new Error('List 1 to 1,000 link destinations.');

  let updates = 0, unresolved = 0;
  const rows = input.map(link => {
    if (/^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/.test(link)) return [link,'—','—','External destination'];
    if (/^[?#]/.test(link)) return [link,moved,link,'Same document'];
    const [,encoded,suffix] = link.match(/^([^?#]*)(.*)$/);
    let decoded;
    try {
      if (/%2f|%5c/i.test(encoded)) throw new Error();
      decoded = decodeURIComponent(encoded);
    } catch {
      unresolved++;
      return [link,'—','—','Invalid URL encoding'];
    }
    const before = resolvePath(parent(original),decoded);
    if (!before || !files.has(before)) {
      unresolved++;
      return [link,before || '—','—','Missing before move'];
    }
    const target = before === original ? moved : before;
    const after = resolvePath(parent(moved),decoded);
    if (after === target) return [link,before,link,'Still points to the same file'];
    updates++;
    const replacement = decoded.startsWith('/') ? '/' + target.split('/').map(encodeURIComponent).join('/') :
      relative(parent(moved),target);
    return [link,before,replacement + suffix,proposed.has(after) ? 'Would point to a different file' : 'Would break'];
  });
  return {
    summary: updates + (updates === 1 ? ' link to update' : ' links to update') + ' · ' + unresolved + ' unresolved before move',
    note: 'Paths resolve against the supplied source tree. Query strings and fragments are carried into proposed replacements.',
    columns: ['Current link','Original target','Link after move','Finding'],
    rows
  };
}

export const app = {
  slug: 'doc-move-links', title: 'Doc Move Links', theme: 'ink', layout: 'wide', action: 'Preview link updates',
  description: 'Plan a document move and see how to rewrite its relative links before changing the file path.',
  fields: [
    { id:'oldPath', label:'Current document path' },
    { id:'newPath', label:'New document path' },
    { id:'destinations', label:'Link destinations', kind:'area', rows:6, file:'.txt',
      help:'Enter one URL or file link per line, such as ../images/diagram.png.' },
    { id:'inventory', label:'Current file paths', kind:'area', rows:6, file:'.txt',
      help:'Paste paths relative to the root, for example a git ls-files list.' }
  ],
  sample: { oldPath:'guide/start.md', newPath:'manual/onboarding/start.md',
    destinations:'install.md#linux\n../images/layout.png\n../faq.md\n#quick-start\nhttps://example.com/help',
    inventory:'guide/start.md\nguide/install.md\nimages/layout.png\nmanual/images/layout.png\nmanual/index.md' },
  solve
};
