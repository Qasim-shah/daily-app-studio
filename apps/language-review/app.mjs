function language(tag) {
  if (!tag) return false;
  try {return Intl.getCanonicalLocales(tag).length===1;} catch {return false;}
}
export function solve({input}) {
  if (!input.trim()) throw new Error('Paste HTML or choose an HTML file.');
  const inert=document.createElement('template');
  const transformed=input.replace(/<html\b/gi,'<article data-studio-document').replace(/<\/html\s*>/gi,'</article>');
  inert.innerHTML=transformed;
  const doc=inert.content.querySelector('[data-studio-document]');
  const entries=[[doc,'Document']];
  for (const node of inert.content.querySelectorAll('[lang],[dir]')) if (node!==doc) entries.push([node,node.localName]);
  let flagged=0;
  const rows=entries.map(([node,label],index)=>{
    const tag=node?.getAttribute('lang')?.trim()||'';
    const direction=node?.getAttribute('dir')?.trim().toLowerCase()||'';
    const review=[];
    if (!tag&&(index===0||node?.hasAttribute('lang'))) review.push('Missing language tag');
    else if (tag&&!language(tag)) review.push('Invalid language tag');
    if (node?.hasAttribute('dir')&&!['ltr','rtl','auto'].includes(direction)) review.push('Invalid direction');
    if (review.length) flagged++;
    return [label,tag,direction,review.join(' · ')||'Valid declaration'];
  });
  return {summary:rows.length+' declarations · '+flagged+(flagged===1?' needs review':' need review'),
    note:'This checks tag syntax. Review the intended reading language on the final page.',
    columns:['Location','Language','Direction','Review'],rows};
}

export const app = { ...{
  "slug": "language-review",
  "title": "Language Review",
  "theme": "berry",
  "action": "Review language markup",
  "description": "Check document and section language tags and writing-direction declarations in HTML.",
  "fields": [
    {
      "id": "input",
      "label": "HTML source",
      "kind": "area",
      "file": ".html,.htm,.txt"
    }
  ],
  "sample": {
    "input": "<!doctype html><html lang=\"en\"><main><p lang=\"fr\">Bonjour</p><p lang=\"en_US\" dir=\"sideways\">Example</p></main></html>"
  }
}, solve };
