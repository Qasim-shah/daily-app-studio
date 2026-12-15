function requireThat(ok,message) { if (!ok) throw new Error(message); }

function lines(s,max=1000) {
  const values=s.trim().split(/\r?\n/).map(x=>x.trim());
  requireThat(values.length<=max && values.every(x=>x && x.length<=4096),'Use 1 to '+max+' nonempty lines, up to 4096 characters each.');
  return values;
}

function label(s) {
  requireThat(/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,63}$/u.test(s),'Use short identifiers without spaces, starting with a letter or digit.');
  return s;
}

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({defs,links}) {
  const counts=new Map(),used=new Set(),names=new Set(),rows=[];
  for(const id of defs.trim()==='-'?[]:lines(defs))counts.set(label(id),(counts.get(id)||0)+1);
  for(const line of lines(links)){
    const [id,...refs]=line.split(/\s+/);
    requireThat(!names.has(label(id)) && refs.length<=40,'Use distinct contributor IDs and at most 40 links per contributor.');
    names.add(id);
    if(!refs.length)rows.push([id,'—',0,'Unlinked']);
    const seen=new Set();
    for(const ref of refs){
      const n=counts.get(label(ref))||0;
      rows.push([id,ref,n,seen.has(ref)?'Repeated link':n===0?'Missing':n>1?'Ambiguous':'Resolved']);
      seen.add(ref);used.add(ref);
    }
  }
  for(const [id,n] of counts)if(!used.has(id))rows.push(['—',id,n,n>1?'Unused duplicate':'Unused']);
  return result(rows.filter(r=>r[3]!=='Resolved').length+' entries need review.','IDs are case sensitive. This checks a transcription of shared links only. Check the original markup for inline affiliations or intentional exceptions.',['Contributor','Target','Definitions','Review'],rows);
}

export const app = {
  "slug": "affiliation-links",
  "title": "Affiliation links",
  "description": "Audit shared affiliation pointers before typesetting. Isolate ambiguous, missing, repeated and unused definitions.",
  "action": "Audit links",
  "theme": "blue",
  "fields": [
    {
      "id": "defs",
      "label": "Affiliation identifiers",
      "help": "One definition ID per line, including duplicates. Use a dash alone for no definitions.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "links",
      "label": "Contributor references",
      "help": "One pseudonymous contributor ID per line followed by its space-separated affiliation IDs. Omit references for an unlinked contributor.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "defs": "inst1\ninst2\ninst2\ninst3",
    "links": "c01 inst1\nc02 inst2 inst4\nc03\nc04 inst1 inst1"
  },
  solve
};
