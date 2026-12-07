import {csvRows} from './common.mjs';
const types=new Set(['string','boolean','number','integer','array','object','null']);
export function solve({input,extra}) {
  const rows=csvRows(input);
  if (rows.length>250) throw new Error('Use up to 250 fields.');
  const seen=new Set(),required=[],entries=[],preview=[];
  for (const [raw,kind,status,description='',...extraFields] of rows) {
    const name=raw.trim(),type=kind?.trim();
    if (!name||name.length>150||seen.has(name)||!types.has(type)||!['required','optional'].includes(status?.trim())||extraFields.length) throw new Error('Use unique field names, a JSON type and required or optional.');
    seen.add(name);
    const needed=status.trim()==='required';
    if (needed) required.push(name);
    entries.push([name,description.trim()?{type,description:description.trim()}:{type}]);
    preview.push([name,type,needed?'Required':'Optional']);
  }
  const schema={$schema:'https://json-schema.org/draft/2020-12/schema',type:'object',
    properties:Object.fromEntries(entries),required,additionalProperties:extra==='open'};
  const body=JSON.stringify(schema,null,2)+'\n';
  return {summary:rows.length+' fields · '+required.length+' required',columns:['Name','Type','Presence'],rows:preview,preview:body,
    artifact:{extension:'json',body,type:'application/schema+json'}};
}

export const app = { ...{
  "slug": "schema-card",
  "title": "Schema Card",
  "theme": "berry",
  "action": "Build JSON schema",
  "description": "Turn a small field specification into a JSON Schema for a flat record.",
  "fields": [
    {
      "id": "input",
      "label": "Field specification",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One name, JSON type, required or optional, and optional description per line."
    },
    {
      "id": "extra",
      "label": "Unlisted fields",
      "initial": "closed",
      "options": [
        [
          "closed",
          "Reject unlisted fields"
        ],
        [
          "open",
          "Allow unlisted fields"
        ]
      ]
    }
  ],
  "sample": {
    "input": "id,string,required,Published identifier\nactive,boolean,optional,Availability\ncount,integer,required,Units counted",
    "extra": "closed"
  }
}, solve };
