import {table,columnIndex} from './common.mjs';
const escape=text=>text.replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n');
function fold(line) {
  const encoder=new TextEncoder();
  const result=[];
  let text='',length=0;
  for (const character of line) {
    const size=encoder.encode(character).length;
    if (length+size>75) {result.push(text);text=' ';length=1;}
    text+=character;length+=size;
  }
  return [...result,text].join('\r\n');
}
export function solve({input}) {
  const data=table(input,'Contact CSV');
  const name=columnIndex(data.columns,'Name'),email=data.columns.indexOf('Email'),phone=data.columns.indexOf('Phone');
  if (email<0&&phone<0||!data.rows.length||data.rows.length>1000) throw new Error('Use 1 to 1,000 names and an Email or Phone column.');
  const cards=[];
  const rows=data.rows.map(row=>{
    const label=row[name].trim(),address=row[email]?.trim()||'',number=row[phone]?.trim()||'';
    if (!label||(!address&&!number)||(address&&!/^[^@\s:;,]+@[^@\s:;,]+$/.test(address))||(number&&!/^[+\d() .x-]+$/i.test(number))) throw new Error('Each contact needs a name and a valid email or telephone number.');
    const fields=['BEGIN:VCARD','VERSION:3.0','FN:'+escape(label),'N:;'+escape(label)+';;;'];
    if (address) fields.push('EMAIL:'+escape(address));
    if (number) fields.push('TEL:'+escape(number));
    fields.push('END:VCARD');cards.push(...fields);
    return [label,address,number];
  });
  return {summary:rows.length+' contact cards ready',columns:['Name','Email','Phone'],rows,
    artifact:{extension:'vcf',body:cards.map(fold).join('\r\n')+'\r\n',type:'text/vcard;charset=utf-8'}};
}

export const app = { ...{
  "slug": "contact-export",
  "title": "Contact Export",
  "theme": "green",
  "action": "Build vCard file",
  "description": "Create a vCard file from a simple contact list for a local address-book import.",
  "fields": [
    {
      "id": "input",
      "label": "Contact CSV",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "Use Name plus Email, Phone, or both. One contact per row."
    }
  ],
  "sample": {
    "input": "Name,Email,Phone\nHana Stone,hana@example.test,+1 555 010 0144\nIra Field,ira@example.test,"
  }
}, solve };
