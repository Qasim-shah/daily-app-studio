function requireThat(ok,message) { if (!ok) throw new Error(message); }

function number(raw,min=-1e9,max=1e9,integer=false) {
  const s=String(raw).trim(), n=Number(s);
  requireThat(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && s.length<=24 && Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isSafeInteger(n)), 'Enter '+(integer?'a whole number':'a number')+' from '+min+' to '+max+'. Check “'+s.slice(0,32)+'”.');
  return n;
}

function round(n,digits=6) { return Number(n.toFixed(digits)); }

function lines(s,max=1000) {
  const values=s.trim().split(/\r?\n/).map(x=>x.trim());
  requireThat(values.length<=max && values.every(x=>x && x.length<=4096),'Use 1 to '+max+' nonempty lines, up to 4096 characters each.');
  return values;
}

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({angles}) {
  const samples=lines(angles).map(s=>number(s,0,360));
  requireThat(samples.every(a=>a<360),'Use 0 for north instead of 360.');
  let east=0,north=0;
  const rows=samples.map((a,i)=>{
    const r=a*Math.PI/180,e=Math.sin(r),n=Math.cos(r);east+=e;north+=n;
    return [i+1,a,round(e),round(n)];
  });
  const strength=Math.hypot(east,north)/samples.length;
  const direction=(Math.atan2(east,north)*180/Math.PI+360)%360;
  const bearing=strength<1e-9?'No preferred direction':Math.round(direction)%360+'°';
  rows.push(['Mean',bearing,round(east/samples.length),round(north/samples.length)]);
  return result(bearing+' · Concentration '+round(strength,8),'Equal weight per reading. Concentration is the mean vector length from 0 to 1. Near zero the bearing is unstable. Keep all headings in one reference system.',['Reading','Bearing','East','North'],rows);
}

export const app = {
  "slug": "heading-mean",
  "title": "Heading mean",
  "description": "Combine compass readings across north and see when opposing directions cancel.",
  "action": "Combine headings",
  "theme": "plum",
  "fields": [
    {
      "id": "angles",
      "label": "Headings in degrees",
      "help": "One heading per line, clockwise from north. Use 0 for north and values below 360.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "angles": "350\n10\n355\n5"
  },
  solve
};
