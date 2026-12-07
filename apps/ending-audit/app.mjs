export async function solve({files}) {
  if (!files.length||files.length>60||files.reduce((sum,file)=>sum+file.size,0)>20*1024*1024) throw new Error('Choose up to 60 text files totaling at most 20 MiB.');
  const rows=[];
  let mixed=0;
  for (const file of files) {
    let text;
    try {text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());}
    catch {rows.push([file.name,'','','','—','Unsupported text encoding']);continue;}
    if (/\x00/.test(text)) {rows.push([file.name,'','','','—','Unsupported text encoding']);continue;}
    const counts={'\r\n':0,'\n':0,'\r':0};
    for (const {0:ending} of text.matchAll(/\r\n|\n|\r/g)) counts[ending]++;
    const types=Object.values(counts).filter(Boolean).length;
    if (types>1) mixed++;
    rows.push([file.name,counts['\r\n'],counts['\n'],counts['\r'],text?(/[\r\n]$/.test(text)?'Present':'Missing'):'Empty',types>1?'Mixed':types===1?'Consistent':'No line breaks']);
  }
  return {summary:rows.length+' files · '+mixed+' mixed',
    columns:['File','CRLF','LF','CR','Final newline','Review'],rows};
}

export const app = { ...{
  "slug": "ending-audit",
  "title": "Ending Audit",
  "theme": "ink",
  "action": "Inspect line endings",
  "description": "Find mixed CRLF, LF and CR line endings and missing final newlines in selected text files.",
  "fields": [
    {
      "id": "files",
      "label": "Text files",
      "kind": "files",
      "wide": true
    }
  ],
  "sample": {
    "files": [
      [
        "readme.txt",
        "first\r\nsecond\nthird\r\n"
      ],
      [
        "notes.txt",
        "one\ntwo"
      ]
    ]
  }
}, solve };
