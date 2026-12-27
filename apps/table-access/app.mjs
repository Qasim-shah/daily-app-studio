export function solve({markup,report}) {
  if (!markup.trim()) throw new Error('Paste HTML or select a file.');
  const doc=document.createElement('template');
  doc.innerHTML=markup;
  const tables=Array.from(doc.content.querySelectorAll('table:not([role="presentation"]):not([role="none"])'));
  const actions=[];
  let flagged=0;
  const rows=tables.map((table,index)=>{
    const own=pattern=>[...table.querySelectorAll(pattern)].filter(node=>node.closest('table')===table);
    const caption=[...table.children].find(node=>node.localName==='caption')?.textContent.trim()||'';
    const headers=own('th');
    const ids=new Map();
    for (const cell of headers) if (cell.id) ids.set(cell.id,(ids.get(cell.id)||0)+1);
    let invalid=0;
    const name=caption || 'Table '+(index+1);
    if (!caption) actions.push([index+1,name,'Table','No caption','Check whether a caption would clarify the topic.']);
    if (!headers.length) actions.push([index+1,name,'Table','No headers','Mark the relevant row or column headings with th.']);
    for (const [n,cell] of own('th,td').entries()) {
      const location='Cell '+(n+1);
      if (cell.localName==='th') {
        if (!cell.textContent.trim() && !cell.getAttribute('aria-label')?.trim() && !cell.hasAttribute('aria-labelledby')) {
          actions.push([index+1,name,location,'Empty header','Check whether this cell needs a descriptive header.']);
        }
        if (cell.hasAttribute('scope') && !/^(row|col|rowgroup|colgroup)$/i.test(cell.getAttribute('scope'))) {
          actions.push([index+1,name,location,'Invalid scope','Use row, col, rowgroup or colgroup.']);
        }
      }
      for (const ref of new Set(cell.getAttribute('headers')?.match(/\S+/g))) {
        if (ids.get(ref)!==1) actions.push([index+1,name,location,'Check ID '+ref,'Reference a unique header in this table.']);
      }
    }
    for (const cell of own('td[headers],th[headers]')) {
      invalid+=(cell.getAttribute('headers').match(/\S+/g)||[]).filter(id=>ids.get(id)!==1).length;
    }
    const notes=[];
    if (!caption) notes.push('Missing caption');
    if (!headers.length) notes.push('No header cells');
    if (invalid) notes.push(invalid+(invalid===1?' invalid header reference':' invalid header references'));
    if (notes.length) flagged++;
    return [index+1,caption,headers.length,own('td').length,notes.join(' · ')||'—'];
  });
  const plan={
    facts:[['Data tables',tables.length],['Flagged tables',new Set(actions.map(r=>r[0])).size],['Review tasks',actions.length]],
    advice:'Cell numbers follow document order within each table. Nested tables are checked separately.'
  };
  if(report==='actions') return {plan,summary:'Cell and header review',columns:['Table','Caption or number','Location','Issue','Next step'],rows:actions};
  return {plan,summary:tables.length+' tables · '+flagged+(flagged===1?' needs review':' need review'),
    note:'Review table structure and screen-reader navigation in the final page.',columns:['Table','Caption','Headers','Data cells','Review'],rows};
}

export const app = { ...{
  "slug": "table-access",
  "title": "Table Access",
  "theme": "ink",
  "action": "Review table markup",
  "description": "Inspect HTML data tables for captions, headings, and broken header references.",
  "fields": [
    {
      "id": "markup",
      "label": "HTML with tables",
      "kind": "area",
      "file": ".html,.htm,.txt"
    }
  ],
  "sample": {
    "markup": "<table><caption>Rooms</caption><tr><th scope=\"col\" id=\"room\">Room</th></tr><tr><td headers=\"room\">Studio</td></tr></table><table><tr><td headers=\"unknown\">Value</td></tr></table>"
  }
}, solve };
