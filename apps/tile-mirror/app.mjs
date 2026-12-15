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

function unique(items) { requireThat(new Set(items).size===items.length,'Remove the repeated identifier or entry.'); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({expected,stored}) {
  function key(line,invert) {
    const [a,b,c]=fields(line,3),z=whole(a,0,30),max=2**z-1,x=whole(b,0,max),y=whole(c,0,max);
    return [z,x,invert?max-y:y].join('/');
  }
  const a=lines(expected).map(s=>key(s,false)),b=stored.trim()==='none'?[]:lines(stored).map(s=>key(s,true));
  unique(a);unique(b);
  const want=new Set(a),have=new Set(b);
  const rows=[...new Set([...a,...b])].map(k=>[k,key(k.replaceAll('/',' '),true),!want.has(k)?'Extra in mirror':have.has(k)?'Found':'Missing']);
  return result(rows.filter(r=>r[2]==='Missing').length+' missing of '+a.length+' requested.','TMS row equals 2 raised to zoom minus 1 minus XYZ row. Assumes square global tile grids with a common origin longitude. No tile content is fetched.',['XYZ','TMS','Inventory'],rows);
}

export const app = {
  "slug": "tile-mirror",
  "title": "Tile mirror",
  "description": "Reconcile a north-origin XYZ request list with a south-origin TMS inventory across zoom levels.",
  "action": "Reconcile tiles",
  "theme": "berry",
  "fields": [
    {
      "id": "expected",
      "label": "Requested XYZ keys",
      "help": "Use zoom column row, separated by spaces. One key per line, zoom 0 to 30.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "stored",
      "label": "Stored TMS keys",
      "help": "Same format, with rows counted from the south. Enter none for an empty inventory.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "expected": "2 1 0\n2 1 1\n3 5 4",
    "stored": "2 1 3\n3 5 3\n1 1 0"
  },
  solve
};
