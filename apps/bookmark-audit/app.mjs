export function solve({markup}) {
  if (!markup.trim()) throw new Error('Paste a browser bookmark export or open its HTML file.');
  const fragment=document.createElement('template');
  fragment.innerHTML=markup;
  const anchors=[...fragment.content.querySelectorAll('a[href]')];
  if (!anchors.length||anchors.length>7000) throw new Error('Use a document with 1 to 7,000 bookmarks.');
  const seen=new Set();
  let repeats=0;
  const rows=anchors.map(anchor=>{
    const href=anchor.getAttribute('href').trim();
    let url;
    try {url=new URL(href);} catch {}
    const eligible=url&&['http:','https:'].includes(url.protocol)&&!url.username&&!url.password;
    let status='Web address';
    if (!eligible) status='Other or invalid link';
    else if (seen.has(url.href)) {status='Repeated web address';repeats++;}
    else seen.add(url.href);
    return [anchor.textContent.trim(),href,status];
  });
  return {summary:rows.length+' bookmarks · '+repeats+(repeats===1?' repeated web address':' repeated web addresses'),
    note:'Addresses include exact path, query and fragment. The checker reads the file without opening its links.',
    columns:['Title','Address','Review'],rows};
}

export const app = { ...{
  "slug": "bookmark-audit",
  "title": "Bookmark Audit",
  "theme": "ink",
  "action": "Review bookmark export",
  "description": "Find repeated web bookmarks and other link types in a browser’s HTML export.",
  "fields": [
    {
      "id": "markup",
      "label": "Bookmark export",
      "kind": "area",
      "file": ".html,.htm,.txt"
    }
  ],
  "sample": {
    "markup": "<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><DT><A HREF=\"https://example.test/guide\">Guide</A><DT><A HREF=\"https://example.test/guide\">Reference guide</A><DT><A HREF=\"file:///sample.txt\">Local notes</A></DL>"
  }
}, solve };
