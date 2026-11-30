const trackers = new Set(['fbclid', 'gclid', 'dclid', 'msclkid', 'igshid', 'ttclid', 'mc_cid', 'mc_eid', 'gbraid', 'wbraid', 'yclid', '_ga', '_gl']);
const signature = /^(?:x-amz-|x-goog-|oauth_)?(?:sig(?:nature|ned)?|credential|token|policy|key-pair-id|access_token|auth|jwt|hmac|expires|expiry|api[-_]?key)$/i;

function clean(line) {
  if (!/^https?:\/\//i.test(line) || /[\s\\]/.test(line)) return [line, '', 'Invalid HTTP(S) URL'];
  try {
    const url = new URL(line);
    if (url.username || url.password) return [line, line, 'Skipped credentials in URL'];
  } catch {
    return [line, '', 'Invalid HTTP(S) URL'];
  }
  const match = line.match(/^([^?#]*)(?:\?([^#]*))?(#.*)?$/);
  if (!match?.[2]) return [line, line, 'Unchanged'];
  const segments = match[2].split('&').map(raw => {
    const original = raw.split('=', 1)[0];
    let name;
    try { name = decodeURIComponent(original.replace(/\+/g, ' ')).toLowerCase(); }
    catch { name = original.toLowerCase(); }
    return { raw, name };
  });
  if (segments.some(({ name }) => signature.test(name))) return [line, line, 'Skipped possible signed URL'];
  const removed = [];
  const kept = [];
  for (const { name, raw } of segments) {
    if (name.startsWith('utm_') || trackers.has(name)) removed.push(name);
    else kept.push(raw);
  }
  if (!removed.length) return [line, line, 'Unchanged'];
  const result = match[1] + (kept.length ? '?' + kept.join('&') : '') + (match[3] || '');
  return [line, result, 'Removed ' + removed.join(', ')];
}

export function solve({ links }) {
  const lines = links.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) throw new Error('Enter one HTTP(S) link per line.');
  if (lines.length > 1000) throw new Error('Use up to 1,000 URLs at a time.');
  const rows = lines.map(clean);
  const changed = rows.filter(row => row[2].startsWith('Removed ')).length;
  const output = rows.filter(row => row[1]).map(row => row[1]).join('\n');
  return {
    summary: changed + ' of ' + rows.length + ' links cleaned.',
    note: 'Known tracking parameters are removed. Other query parameters and fragments are preserved.',
    columns: ['Original', 'Output', 'Change'], rows,
    artifact: output ? { extension: 'txt', body: output + '\n', type: 'text/plain;charset=utf-8' } : null
  };
}

export const app = {
  slug: 'clear-queue', title: 'Clear Queue', theme: 'ink', action: 'Clean links',
  description: 'Remove known tracking parameters from a list of links before sharing them.',
  fields: [{ id: 'links', label: 'Links', kind: 'area', help: 'One HTTP(S) URL per line.', rows: 8 }],
  sample: { links: 'https://example.com/guide?lang=en&utm_source=news#intro\nhttps://example.com/download?signature=demo&utm_medium=email\nthis is not a URL' },
  solve
};
