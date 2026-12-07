import {csvRows, escapeHtml} from './common.mjs';
export function solve({input,title}) {
  const text=title.trim();
  const rows=csvRows(input);
  if (!text||text.length>140||rows.length>300) throw new Error('Enter a title and up to 300 checks.');
  const sections=new Map();
  for (const [raw,item,...extra] of rows) {
    const group=raw.trim(),check=item?.trim();
    if (!group||!check||extra.length||check.length>400) throw new Error('Every row needs a section and a short check.');
    if (!sections.has(group)) sections.set(group,[]);
    sections.get(group).push(check);
  }
  const output=[...sections].map(([group,checks])=>'<section><h2>'+escapeHtml(group)+'</h2><table><thead><tr><th scope="col">Check</th><th scope="col">Done</th><th scope="col">Notes</th></tr></thead><tbody>'+
    checks.map(check=>'<tr><td>'+escapeHtml(check)+'</td><td>□</td><td></td></tr>').join('')+'</tbody></table></section>').join('\n');
  const css='@page{margin:14mm}body{margin:0;font:11pt/1.4 system-ui,sans-serif;color:#15302a}table{border-collapse:collapse;width:100%;margin-bottom:1em}thead{display:table-header-group}td,th{border:1px solid #65736d;padding:.4em;text-align:left}td:nth-child(2){width:4em}td:nth-child(3){width:32%}h2{break-after:avoid}tr{break-inside:avoid}@media screen{body{max-width:50rem;margin:2rem auto;padding:0 1rem}}';
  const body='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+escapeHtml(text)+'</title><style>'+css+'</style><body><main><h1>'+escapeHtml(text)+'</h1><p>Reviewed by _____________________________________ &nbsp; Date ______________</p>'+output+'</main></body></html>';
  return {summary:rows.length+' checks · '+sections.size+' sections',columns:['Section','Check'],rows,
    artifact:{extension:'html',body,type:'text/html;charset=utf-8'}};
}

export const app = { ...{
  "slug": "checklist-print",
  "title": "Checklist Print",
  "theme": "earth",
  "action": "Make printable checklist",
  "description": "Create a printable sign-off sheet with grouped checks and space for notes.",
  "fields": [
    {
      "id": "input",
      "label": "Checklist items",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One section and check per line."
    },
    {
      "id": "title",
      "label": "Checklist title",
      "initial": "Handoff checks"
    }
  ],
  "sample": {
    "input": "Setup,Confirm projector\nSetup,Open captions\nClose,Return room key",
    "title": "Workshop handoff"
  }
}, solve };
