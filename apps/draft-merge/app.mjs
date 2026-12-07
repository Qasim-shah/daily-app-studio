import {table,columnIndex} from './common.mjs';
export function solve({input,template}) {
  const data=table(input,'Merge data');
  if (!data.rows.length||data.rows.length>300||!template.trim()||template.length>10_000) throw new Error('Use up to 300 data rows and a template of up to 10,000 characters.');
  const marker=/\{\{\s*([^{}]+?)\s*\}\}/g;
  const markers=[...template.matchAll(marker)];
  const keys=[...new Set(markers.map(match=>match[1].trim()))];
  if (!keys.length) throw new Error('Include at least one field marker, such as {{Name}}.');
  const indices=new Map(keys.map(key=>[key,columnIndex(data.columns,key)]));
  const fixed=template.length-markers.reduce((n,match)=>n+match[0].length,0);
  const offsets=markers.map(match=>indices.get(match[1].trim()));
  let total=0;
  const rows=data.rows.map((record,index)=>{
    total+=offsets.reduce((n,column)=>n+record[column].length,fixed)+32;
    if (total>5_000_000) throw new Error('This merge exceeds five million output characters.');
    const body=template.replace(marker,(_,key)=>record[indices.get(key.trim())]);
    const blanks=keys.filter(key=>!record[indices.get(key)].trim()).length;
    return [index+1,body,blanks?blanks+' blank fields':'Ready'];
  });
  const body=rows.map(([id,text])=>'--- Draft '+id+' ---\n'+text).join('\n\n')+'\n';
  return {summary:rows.length+' drafts · '+keys.length+' template fields',note:'Review the drafts and fill any blank fields before using them.',
    columns:['Draft','Text','Review'],rows,artifact:{extension:'txt',body,type:'text/plain;charset=utf-8'}};
}

export const app = { ...{
  "slug": "draft-merge",
  "title": "Draft Merge",
  "theme": "plum",
  "action": "Make editable drafts",
  "description": "Fill a plain-text template from CSV rows and download the drafts for review.",
  "fields": [
    {
      "id": "input",
      "label": "Merge data",
      "kind": "area",
      "file": ".csv,.txt"
    },
    {
      "id": "template",
      "label": "Draft template",
      "kind": "area",
      "file": ".txt",
      "help": "Use {{Header name}} for a field in the CSV."
    }
  ],
  "sample": {
    "input": "Name,Topic\nAvery,Print samples\nJules,Venue map",
    "template": "Hi {{Name}},\nHere is the note about {{Topic}}."
  },
  "layout": "wide"
}, solve };
