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

function label(s) {
  requireThat(/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,63}$/u.test(s),'Use short identifiers without spaces, starting with a letter or digit.');
  return s;
}

function unique(items) { requireThat(new Set(items).size===items.length,'Remove the repeated identifier or entry.'); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({size,orientation,marks}) {
  const [w,h]=fields(size,2).map(s=>whole(s,1)),o=whole(orientation,1,8);
  const rows=lines(marks).map(line=>{
    const [id,s,t]=fields(line,3),x=whole(s,0,w-1),y=whole(t,0,h-1);
    const l=w-1-x,b=h-1-y;
    const [u,v]=[[x,y],[l,y],[l,b],[x,b],[y,x],[b,x],[b,l],[y,l]][o-1];
    return [label(id),x,y,u,v];
  });
  unique(rows.map(r=>r[0]));
  return result('Upright size '+(o>4?h:w)+' × '+(o>4?w:h)+' pixels.','Coordinates are zero-based from the displayed top left. Skip this transform if your editor already applied orientation. No image is opened.',['Marker','Raw X','Raw Y','Proof X','Proof Y'],rows);
}

export const app = {
  "slug": "upright-markers",
  "title": "Upright markers",
  "description": "Move retouch markers from stored pixel coordinates to an upright proof using any of the eight EXIF orientations.",
  "action": "Remap markers",
  "theme": "ink",
  "fields": [
    {
      "id": "size",
      "label": "Stored width and height",
      "help": "Two pixel counts before orientation is applied."
    },
    {
      "id": "orientation",
      "label": "EXIF orientation",
      "help": "Use the original numeric code 1 through 8."
    },
    {
      "id": "marks",
      "label": "Raw markers",
      "help": "ID X Y on each line. Count from zero at the upper left.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "size": "5 3",
    "orientation": "6",
    "marks": "edge 4 1\ncorner 0 0\nbase 1 2"
  },
  solve
};
