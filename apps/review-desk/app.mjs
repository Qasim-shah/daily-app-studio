import {table,columnIndex} from './common.mjs';
const valid=new Set(['Pending','Keep','Follow up','Archive']);
export async function solve({input}) {
  const source=table(input,'Review items');
  if (!source.rows.length||source.rows.length>250) throw new Error('Use 1 to 250 review items.');
  const id=columnIndex(source.columns,'ID'),title=columnIndex(source.columns,'Title'),decision=source.columns.indexOf('Decision');
  const known=new Set();
  const records=source.rows.map(row=>{
    const key=row[id].trim(),name=row[title].trim(),status=row[decision]?.trim()||'Pending';
    if (!key||!name||known.has(key)||!valid.has(status)) throw new Error('Use unique IDs, item titles and recognized review decisions.');
    known.add(key);
    return [key,name,status];
  });
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(records.map(item=>item.slice(0,2)))));
  const key='app-studio.review-desk.'+Array.from(new Uint8Array(hash),part=>part.toString(16).padStart(2,'0')).join('');
  return {summary:records.length+' items ready for review',
    note:'Filter decisions or reopen a reviewed item. A Decision column takes priority over saved choices.',review:{records,key,imported:decision!==-1}};
}

export const app = { ...{
  "slug": "review-desk",
  "title": "Review Desk",
  "theme": "green",
  "action": "Open review queue",
  "description": "Walk through a local item list, record a decision for each item, and export the queue.",
  "fields": [
    {
      "id": "input",
      "label": "Review items",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use ID and Title headers. An optional Decision column resumes an exported queue."
    }
  ],
  "sample": {
    "input": "ID,Title\nQ01,Check kiosk labels\nQ02,Confirm caption upload\nQ03,Retest print margins"
  }
}, solve };
