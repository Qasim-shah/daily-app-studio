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
function solve({points}) {
  const uniqueAngles=[...new Set(lines(points).map(s=>number(s,-180,180)).map(x=>x===180?-180:x))].sort((a,b)=>a-b);
  const gaps=uniqueAngles.map((end,i)=>{
    const start=uniqueAngles[(i+1)%uniqueAngles.length];
    return {start,end,span:360-(start+(i===uniqueAngles.length-1?360:0)-end)};
  });
  gaps.sort((a,b)=>a.span-b.span||a.start-b.start);
  const {start,end,span}=gaps[0];
  const windows=start>end?[[start,180],[-180,end]]:[[start,end]];
  const rows=windows.map(([a,b],i)=>['Window '+(i+1),a,b,round(b-a,9)]);
  rows.push(['Full arc',start,end,round(span,9)]);
  return result(round(span,9)+'° span · '+(start>end?'Crosses the date line':'Single window'),'Largest empty arc removed. Equally short choices '+gaps.filter(g=>Math.abs(g.span-span)<1e-10).length+'. Ties prefer the lowest start longitude. Bounds cover sample points only.',['Extent','West °','East °','Width °'],rows);
}

export const app = {
  "slug": "pacific-bounds",
  "title": "Pacific bounds",
  "description": "Fit longitude samples into the shortest map window and split a date-line crossing into ordinary display ranges.",
  "action": "Fit map window",
  "theme": "ink",
  "fields": [
    {
      "id": "points",
      "label": "Longitudes",
      "help": "One signed longitude per line from −180 to 180 inclusive. East is positive.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "points": "179\n-179\n178.5\n-178"
  },
  solve
};
