export function solve({markup,host}) {
  if (!markup.trim()||/<!\s*(DOCTYPE|ENTITY)\b/i.test(markup)) throw new Error('Paste a sitemap without a custom document type.');
  const document=new DOMParser().parseFromString(markup,'application/xml');
  if (document.querySelector('parsererror')||document.documentElement.localName!=='urlset') throw new Error('Use valid sitemap XML with a urlset element.');
  const entries=[...document.documentElement.children].filter(child=>child.localName==='url');
  if (!entries.length||entries.length>6000) throw new Error('Use a sitemap with 1 to 6,000 page entries.');
  const expected=host.trim().toLowerCase();
  if (expected&&(!/^[a-z\d.-]+$/i.test(expected)||expected.startsWith('.')||expected.endsWith('.'))) throw new Error('Enter a hostname such as example.test.');
  const seen=new Set();
  let flags=0;
  const rows=entries.map((item,index)=>{
    const loc=[...item.children].filter(child=>child.localName==='loc');
    const raw=loc[0]?.textContent.trim()||'';
    const warnings=[];
    if (loc.length!==1) warnings.push('Expected one location');
    let url;
    try {url=new URL(raw);} catch {}
    if (!/^https?:\/\//i.test(raw)||!url||!['http:','https:'].includes(url.protocol)||url.username||url.password||url.hash) warnings.push('Unusable page URL');
    else {
      if (seen.has(url.href)) warnings.push('Duplicate URL');
      seen.add(url.href);
      if (expected&&url.hostname.toLowerCase()!==expected) warnings.push('Different hostname');
    }
    if (warnings.length) flags++;
    return [index+1,raw,warnings.join(' · ')||'—'];
  });
  return {summary:rows.length+' pages · '+flags+(flags===1?' needs review':' need review'),note:'Checks the contents of the supplied file. URL availability can be verified on the deployed site.',
    columns:['Position','Location','Review'],rows};
}

export const app = { ...{
  "slug": "sitemap-review",
  "title": "Sitemap Review",
  "theme": "green",
  "action": "Review listed pages",
  "description": "Inspect a sitemap URL list for repeats, off-host entries, and unusable links.",
  "fields": [
    {
      "id": "markup",
      "label": "Sitemap XML",
      "kind": "area",
      "file": ".xml,.txt"
    },
    {
      "id": "host",
      "label": "Expected hostname",
      "help": "Optional. Example example.test"
    }
  ],
  "sample": {
    "markup": "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\"><url><loc>https://example.test/guide</loc></url><url><loc>https://example.test/guide</loc></url><url><loc>https://other.test/contact</loc></url></urlset>",
    "host": "example.test"
  }
}, solve };
