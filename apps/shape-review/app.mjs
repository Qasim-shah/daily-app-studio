import {json,isObject,pointer} from './common.mjs';
function kind(value) {
  if (value===null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (typeof value==='number') return Number.isInteger(value)?'integer':'number';
  return typeof value;
}
export function solve({input}) {
  const docs=json(input,'Input');
  if (!Array.isArray(docs)||!docs.length||docs.length>3000||docs.some(row=>!isObject(row))) {
    throw new Error('Provide an array with 1 to 3,000 JSON objects.');
  }
  const fields=new Map();
  function visit(value,path) {
    if (path.length>24) throw new Error('Use documents with up to 24 nested object levels.');
    const id=pointer(path);
    if (!fields.has(id)) fields.set(id,{present:0,types:new Set()});
    if (fields.size>2000) throw new Error('This input exceeds 2,000 unique field paths.');
    const field=fields.get(id);
    field.present++;
    field.types.add(kind(value));
    if (isObject(value)) for (const [child,contents] of Object.entries(value)) visit(contents,[...path,child]);
  }
  docs.forEach(doc=>Object.entries(doc).forEach(([field,value])=>visit(value,[field])));
  const rows=[...fields].map(([path,field])=>[path,field.present,docs.length-field.present,[...field.types].sort().join(', ')]);
  return {summary:docs.length+' records · '+rows.length+' field paths',
    note:'Paths use JSON Pointer notation. Arrays are treated as single field values.',
    columns:['Path','Present','Missing','Observed types'],rows};
}

export const app = { ...{
  "slug": "shape-review",
  "title": "Shape Review",
  "theme": "ink",
  "action": "Review JSON shape",
  "description": "See which fields appear in an array of JSON records, which are missing, and which mix types.",
  "fields": [
    {
      "id": "input",
      "label": "JSON records",
      "kind": "area",
      "file": ".json,.txt"
    }
  ],
  "sample": {
    "input": "[{\"name\":\"Blue\",\"meta\":{\"size\":4},\"ready\":true},{\"name\":\"Green\",\"meta\":{\"size\":\"small\"}},{\"name\":\"Rose\",\"meta\":null,\"ready\":false}]"
  }
}, solve };
