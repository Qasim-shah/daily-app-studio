export function solve({markup}) {
  if (!markup.trim()) throw new Error('Paste RSS XML or open a feed file.');
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(markup)) throw new Error('Use an RSS file without an external or custom document type.');
  const doc=new DOMParser().parseFromString(markup,'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('The feed contains invalid XML.');
  const root=doc.documentElement;
  if (root.nodeName !== 'rss' || root.getAttribute('version') !== '2.0') throw new Error('This check accepts RSS version 2.0.');
  const single = (parent, name) => Array.from(parent.children).find(node => node.nodeName === name);
  const channel=single(root,'channel');
  if (!channel) throw new Error('RSS is missing its channel element.');
  const text = (parent,name) => single(parent,name)?.textContent.trim() || '';
  const rows=[];
  for (const key of ['title','link','description']) if (!text(channel,key)) rows.push(['Channel','Missing '+key,'']);
  const items=Array.from(channel.children).filter(node=>node.nodeName==='item');
  const ids=new Map();
  const datePattern=/^(?:[A-Za-z]{3},\s*)?\d{1,2}\s+[A-Za-z]{3}\s+\d{2,4}\s+\d{2}:\d{2}(?::\d{2})?\s+(?:[+-]\d{4}|[A-Za-z]{1,5})$/;
  for (const [index,item] of items.entries()) {
    const title=text(item,'title');
    const label=title || 'Item '+(index+1);
    if (!title && !text(item,'description')) rows.push([label,'Missing title and description','']);
    const guid=text(item,'guid');
    if (guid && ids.has(guid)) rows.push([label,'Repeated GUID','Also used by '+ids.get(guid)]);
    else if (guid) ids.set(guid,label);
    const date=text(item,'pubDate');
    if (date && (!datePattern.test(date) || !Number.isFinite(Date.parse(date)))) rows.push([label,'Invalid publication date',date]);
  }
  return {summary:items.length+' items · '+rows.length+' findings',columns:['Location','Finding','Detail'],rows};
}

export const app = { ...{
  "slug": "feed-audit",
  "title": "Feed Audit",
  "theme": "ink",
  "action": "Audit RSS",
  "description": "Check an RSS 2.0 feed file for channel fields, reused item identifiers, and date problems.",
  "fields": [
    {
      "id": "markup",
      "label": "RSS document",
      "kind": "area",
      "file": ".xml,.rss,.txt"
    }
  ],
  "sample": {
    "markup": "<?xml version=\"1.0\"?><rss version=\"2.0\"><channel><title>Week in photos</title><link>https://example.test</link><description>A photo journal</description><item><title>Park walk</title><guid>walk</guid></item><item><title>Second walk</title><guid>walk</guid><pubDate>misc</pubDate></item></channel></rss>"
  }
}, solve };
