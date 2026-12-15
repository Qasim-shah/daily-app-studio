function requireThat(ok,message) { if (!ok) throw new Error(message); }

function number(raw,min=-1e9,max=1e9,integer=false) {
  const s=String(raw).trim(), n=Number(s);
  requireThat(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && s.length<=24 && Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isSafeInteger(n)), 'Enter '+(integer?'a whole number':'a number')+' from '+min+' to '+max+'. Check “'+s.slice(0,32)+'”.');
  return n;
}

function whole(s,min=0,max=1e9) { return number(s,min,max,true); }

function lines(s,max=1000) {
  const values=s.trim().split(/\r?\n/).map(x=>x.trim());
  requireThat(values.length<=max && values.every(x=>x && x.length<=4096),'Use 1 to '+max+' nonempty lines, up to 4096 characters each.');
  return values;
}

function fields(s,count) {
  const a=s.trim().split(/\s+/);
  requireThat(a.length===count,'Expected '+count+' entries on “'+s.slice(0,36)+'”.');
  return a;
}

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({count,received}) {
  const n=whole(count,1,1000);
  const marks=lines(received).map(s=>{
    const [v,i]=fields(s,2);return (whole(v,1)-1)*n+whole(i,1,n)-1;
  });
  requireThat(marks.length>=2,'Add another confirmed issue.');
  const fmt=k=>'V'+(Math.floor(k/n)+1)+' #'+(k%n+1);
  const rows=[];let missing=0;
  for(let i=1;i<marks.length;i++){
    const a=marks[i-1],b=marks[i];
    requireThat(b>a,'Check for repeats or reversed order near '+fmt(b)+'.');
    missing+=b-a-1;
    rows.push([fmt(a),fmt(b),b-a-1,b===a+1?'Complete':fmt(a+1),b===a+1?'—':fmt(b-1)]);
  }
  return result(missing+' missing between confirmed endpoints.','Each gap includes its first and last missing issue. Combined issues, supplements and changes in publication frequency require separate review.',['After','Before','Missing','First missing','Last missing'],rows);
}

export const app = {
  "slug": "serial-gaps",
  "title": "Serial gaps",
  "description": "Find missing issues between received volumes even when issue numbers restart at one.",
  "action": "Find issue gaps",
  "theme": "ink",
  "fields": [
    {
      "id": "count",
      "label": "Issues per volume",
      "help": "Use a constant publication cycle, up to 1000 issues."
    },
    {
      "id": "received",
      "label": "Received in issue order",
      "help": "Enter volume and issue number on each line. Include at least two confirmed endpoints.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "count": "4",
    "received": "2 3\n3 2\n3 4\n4 1"
  },
  solve
};
