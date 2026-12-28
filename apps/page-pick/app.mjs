function select(input,total,allowAll) {
  const raw=input.trim();
  if (!raw) return new Set();
  if (allowAll&&raw.toLowerCase()==='all') return new Set(Array.from({length:total},(_,i)=>i+1));
  const result=new Set();
  for (const part of raw.split(',')) {
    const value=part.trim().match(/^(\d+)(?:\s*[-–]\s*(\d+))?$/);
    if (!value) throw new Error('Check the page range '+part+'.');
    const first=Number(value[1]),last=Number(value[2]||first);
    if (first<1||last<first||last>total) throw new Error('Ranges must stay between page 1 and '+total+'.');
    for (let i=first;i<=last;i++) result.add(i);
  }
  return result;
}
export function solve({total,include,exclude,subset='all'}) {
  const count=Number(total);
  if (!Number.isInteger(count)||count<1||count>9999||!include.trim()) throw new Error('Enter a page count from 1 to 9,999 and a selection.');
  const included=select(include,count,true);
  for (const n of select(exclude,count,false)) included.delete(n);
  if (!['all','odd','even'].includes(subset)) throw new Error('Choose all, odd or even pages.');
  const pages=[...included].filter(n=>subset==='all'||n%2===(subset==='odd'?1:0)).sort((a,b)=>a-b);
  if (!pages.length) throw new Error('No pages remain in the selection.');
  const ranges=[];
  for (const page of pages) {
    const current=ranges.at(-1);
    if (current&&current[1]+1===page) current[1]=page;
    else ranges.push([page,page]);
  }
  const rows=ranges.map(([a,b])=>[a===b?String(a):a+'-'+b,b-a+1]);
  const body=rows.map(row=>row[0]).join(',')+'\n';
  const note = subset==='all'?'Ranges are in document order.':'Only '+subset+' page numbers remain after exclusions.';
  return {note, summary:pages.length+(pages.length===1?' page selected · ':' pages selected · ')+rows.length+(rows.length===1?' range':' ranges'),columns:['Range','Pages'],rows,preview:body,
    artifact:{extension:'txt',body,type:'text/plain;charset=utf-8'}};
}

export const app = { ...{
  "slug": "page-pick",
  "title": "Page Pick",
  "theme": "ink",
  "action": "Prepare page selection",
  "description": "Validate and compress a custom selection of pages for a print or export dialog.",
  "fields": [
    {
      "id": "total",
      "label": "Document page count",
      "kind": "number"
    },
    {
      "id": "include",
      "label": "Pages to include",
      "help": "Use numbers, ranges, or all."
    },
    {
      "id": "exclude",
      "label": "Pages to exclude",
      "help": "Optional. Example 2,5–7"
    },
    {
      "id": "subset",
      "label": "After exclusions",
      "initial": "all",
      "options": [["all","All selected pages"],["odd","Odd pages only"],["even","Even pages only"]]
    }
  ],
  "sample": {
    "total": "12",
    "include": "1-6,9,10,10",
    "exclude": "3,9",
    "subset": "all"
  }
}, solve };
