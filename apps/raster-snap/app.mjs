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
function solve({origin,size,extents}) {
  const [ox,oy]=fields(origin,2).map(s=>whole(s,-1e9)),step=whole(size,1);
  const rows=lines(extents).map(line=>{
    const [id,...coords]=fields(line,5),[a,b,c,d]=coords.map(s=>whole(s,-1e9));
    requireThat(a<c&&b<d,'Each maximum must exceed the corresponding minimum.');
    const x=Math.floor((a-ox)/step),y=Math.floor((b-oy)/step),u=Math.ceil((c-ox)/step),v=Math.ceil((d-oy)/step);
    const count=BigInt(u-x)*BigInt(v-y),tight=BigInt(Math.ceil((c-a)/step))*BigInt(Math.ceil((d-b)/step));
    return [label(id),ox+x*step,oy+y*step,ox+u*step,oy+v*step,String(count),String(count-tight)];
  });
  unique(rows.map(r=>r[0]));
  const total=rows.reduce((a,r)=>a+BigInt(r[5]),0n);
  return result(total+' cells across '+rows.length+' independent crops.','Extra compares the aligned box to the same width and height rounded up without a fixed origin. Overlap counts once per crop.',['Crop','Min X','Min Y','Max X','Max Y','Cells','Extra'],rows);
}

export const app = {
  "slug": "raster-snap",
  "title": "Raster snap",
  "description": "Expand a crop to cover whole grid cells and measure the extra cells caused by an offset origin.",
  "action": "Snap bounds",
  "theme": "plum",
  "fields": [
    {
      "id": "origin",
      "label": "Grid origin",
      "help": "X Y in whole map units. Use one projected coordinate system throughout."
    },
    {
      "id": "size",
      "label": "Square cell size",
      "help": "Positive whole map units. Scale all inputs equally for fractional units."
    },
    {
      "id": "extents",
      "label": "Crop bounds",
      "help": "One per line. ID, minimum X, minimum Y, maximum X, maximum Y separated by spaces.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "origin": "0 0",
    "size": "10",
    "extents": "north 1 1 11 11\nwest -20 -10 0 0"
  },
  solve
};
