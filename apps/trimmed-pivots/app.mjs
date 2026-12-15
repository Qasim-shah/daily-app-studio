function requireThat(ok,message) { if (!ok) throw new Error(message); }

function number(raw,min=-1e9,max=1e9,integer=false) {
  const s=String(raw).trim(), n=Number(s);
  requireThat(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && s.length<=24 && Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isSafeInteger(n)), 'Enter '+(integer?'a whole number':'a number')+' from '+min+' to '+max+'. Check “'+s.slice(0,32)+'”.');
  return n;
}

function whole(s,min=0,max=1e9) { return number(s,min,max,true); }

function round(n,digits=6) { return Number(n.toFixed(digits)); }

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

function label(s) {
  requireThat(/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,63}$/u.test(s),'Use short identifiers without spaces, starting with a letter or digit.');
  return s;
}

function unique(items) { requireThat(new Set(items).size===items.length,'Remove the repeated identifier or entry.'); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({point,frames}) {
  const [x,y]=fields(point,2).map(s=>number(s,0));
  const rows=lines(frames).map(line=>{
    const [id,a,b,w,h]=fields(line,5),dx=x-whole(a),dy=y-whole(b);
    const u=dx/whole(w,1),v=dy/whole(h,1),ok=u>=0&&v>=0&&u<=1&&v<=1;
    return [label(id),round(dx),round(dy),ok?round(u):'—',ok?round(v):'—',ok?'Inside':'Extend crop'];
  });
  unique(rows.map(r=>r[0]));
  return result(rows.filter(r=>r[5]==='Inside').length+' of '+rows.length+' anchors preserved.','Normalized U and V include the edges 0 and 1. Use the signed offsets to adjust missed crops. Rotated atlas frames need to be unrotated first.',['Frame','Offset X','Offset Y','U','V','Review'],rows);
}

export const app = {
  "slug": "trimmed-pivots",
  "title": "Trimmed pivots",
  "description": "Keep the same contact point across cropped animation frames. Flag crops that lose it.",
  "action": "Map pivots",
  "theme": "ink",
  "fields": [
    {
      "id": "point",
      "label": "Original anchor",
      "help": "X Y in pixels from the lower left. Use edge coordinates."
    },
    {
      "id": "frames",
      "label": "Trim rectangles",
      "help": "One frame per line. Enter ID, left, bottom, width and height separated by spaces.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "point": "24 8",
    "frames": "walk01 8 0 32 32\nwalk02 12 4 24 40\nwalk03 28 0 16 32"
  },
  solve
};
