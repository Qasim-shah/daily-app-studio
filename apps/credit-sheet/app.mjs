import {csvRows} from './common.mjs';
const md=value=>value.replace(/[\\\x60*_[\]<>]/g,'\\$&').replace(/\r\n?|\n/g,' ');
export function solve({input}) {
  const seen=new Set();
  const rows=csvRows(input).map(([title,creator,source,note,...extra],i)=>{
    if (![title,creator,source,note].every(value=>value?.trim())||extra.length) throw new Error('Complete the four credit fields on line '+(i+1)+'.');
    let url;
    try {url=new URL(source.trim());} catch {throw new Error('Enter a complete source URL on line '+(i+1)+'.');}
    if (!['https:','http:'].includes(url.protocol)||url.username||url.password||/[<>]/.test(url.href)) throw new Error('Use a public web URL on line '+(i+1)+'.');
    if (seen.has(url.href)) throw new Error('The same source appears twice. Check line '+(i+1)+'.');
    seen.add(url.href);
    return [title.trim(),creator.trim(),url.href,note.trim()];
  });
  const body='# Asset credits\n\n'+rows.map(([title,creator,url,note])=>'- **'+md(title)+'** · '+md(creator)+' · <'+url+'> · '+md(note)).join('\n')+'\n';
  return {summary:rows.length+' credits ready',note:'Use the rights and source details supplied by your team.',columns:['Asset','Creator','Source','License note'],rows,
    preview:body,artifact:{extension:'md',body,type:'text/markdown;charset=utf-8'}};
}

export const app = { ...{
  "slug": "credit-sheet",
  "title": "Credit Sheet",
  "theme": "earth",
  "action": "Build credit list",
  "description": "Turn asset credits into a Markdown handoff with titles, creators, sources, and license notes.",
  "fields": [
    {
      "id": "input",
      "label": "Asset credits",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One title, creator, source URL, and license note per line."
    }
  ],
  "sample": {
    "input": "Lobby photo,C. Rowan,https://example.test/lobby,Provided by author\nMap icon,Team Iris,https://example.test/map,CC BY 4.0"
  }
}, solve };
