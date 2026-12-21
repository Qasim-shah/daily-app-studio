import { columnIndex, csv, table } from './common.mjs';

function absoluteUrl(value) {
  try {
    const url = new URL(value.trim());
    if (['http:', 'https:'].includes(url.protocol) && !url.hash && !url.username && !url.password) return url.href;
  } catch {}
  throw new Error('Use absolute HTTP or HTTPS page URLs without fragments.');
}

function tag(value) {
  const code = value.trim();
  if (code.toLowerCase() === 'x-default') return 'x-default';
  try {
    if (!/^[a-z]{2,3}(?:-[a-z]{4})?(?:-[a-z]{2})?$/i.test(code)) throw new Error();
    return Intl.getCanonicalLocales(code)[0];
  } catch {
    throw new Error('Use language tags such as en, en-GB, zh-Hans, or x-default.');
  }
}

export function solve({ pages, links }) {
  const inventory = table(pages, 'The page list');
  const declared = table(links, 'The alternate links');
  const localeColumn = columnIndex(inventory.columns, 'Locale');
  const urlColumn = columnIndex(inventory.columns, 'URL');
  const linkFields = ['Page', 'Locale', 'Alternate'].map(field => columnIndex(declared.columns, field));
  if (inventory.rows.length < 2 || inventory.rows.length > 40) throw new Error('List 2 to 40 locale variants for one page group.');
  const targets = new Map();
  for (const row of inventory.rows) {
    const locale = tag(row[localeColumn]);
    if (targets.has(locale)) throw new Error('Locale appears twice in the page list: ' + locale + '.');
    targets.set(locale, absoluteUrl(row[urlColumn]));
  }
  const pageUrls = new Set(targets.values());
  if (pageUrls.size < 2) throw new Error('List at least two distinct page URLs.');
  const actual = new Map([...pageUrls].map(page => [page, new Map()]));
  const rows = [];
  for (const row of declared.rows) {
    const [page, locale, alternate] = linkFields.map(column => row[column]);
    const from = absoluteUrl(page), code = tag(locale), to = absoluteUrl(alternate);
    if (!actual.has(from)) {
      rows.push([from, code, to, '—', 'Source page outside inventory']);
      continue;
    }
    const group = actual.get(from);
    if (group.has(code)) {
      rows.push([from, code, to, targets.get(code) ?? '—', 'Repeated alternate declaration']);
      continue;
    }
    group.set(code, to);
    if (!targets.has(code)) rows.push([from, code, to, '—', 'Locale outside inventory']);
  }
  for (const [page, alternates] of actual) {
    for (const [locale, expected] of targets) {
      const observed = alternates.get(locale);
      if (observed === expected) continue;
      rows.push([page, locale, observed ?? '—', expected, observed ? 'Alternate points elsewhere' :
        page === expected ? 'Self reference missing' : 'Missing alternate link']);
    }
  }
  const columns = ['Page', 'Locale', 'Declared alternate', 'Expected alternate', 'Finding'];
  return {
    summary: pageUrls.size + ' pages · ' + rows.length + (rows.length === 1 ? ' finding' : ' findings'),
    note: 'Each page in the supplied group is checked against the full locale inventory. The audit uses the link data you provide.',
    columns, rows, artifact: { extension: 'csv', body: csv([columns, ...rows]), type: 'text/csv;charset=utf-8' }
  };
}

export const app = {
  slug: 'locale-return-check', title: 'Locale Return Check', theme: 'blue', layout: 'wide', action: 'Check locale links',
  description: 'Audit reciprocal hreflang links and find missing or misdirected alternate declarations before a multilingual handoff.',
  fields: [
    { id: 'pages', label: 'Localized pages CSV', kind: 'area', rows: 6, file: '.csv', help: 'Use Locale and URL columns for one group of equivalent pages.' },
    { id: 'links', label: 'Declared alternates CSV', kind: 'area', rows: 8, file: '.csv', help: 'Use Page, Locale, and Alternate columns.' }
  ],
  sample: {
    pages: 'Locale,URL\nen,https://example.test/en/\nfr,https://example.test/fr/',
    links: 'Page,Locale,Alternate\nhttps://example.test/en/,en,https://example.test/en/\nhttps://example.test/en/,fr,https://example.test/fr/\nhttps://example.test/fr/,fr,https://example.test/fr/'
  },
  solve
};
