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
function solve({scores}) {
  const values=lines(scores).map(s=>{
    const [id,n]=fields(s,2);return [label(id),whole(n,-1e6,1e6)];
  });
  requireThat(values.length>=2,'Enter at least two pairs.');unique(values.map(r=>r[0]));
  const top=values.length-1;
  const rows=values.map(([id,n])=>{
    const wins=values.filter(r=>r[1]<n).length,ties=values.filter(r=>r[1]===n).length-1;
    const mp=wins+ties/2;
    return [id,n,wins,ties,mp,2*mp,round(100*mp/top,2)];
  });
  return result('Top '+top+' · '+rows.reduce((s,r)=>s+r[4],0)+' matchpoints distributed.','One point per lower score and half per other equal score. Percentages use the unrounded matchpoints. Refer adjustments, fouled boards and unequal comparisons to the director.',['Pair','Score','Lower','Tied','MP','Double MP','% of top'],rows);
}

export const app = {
  "slug": "board-matchpoints",
  "title": "Board matchpoints",
  "description": "Audit a single duplicate bridge board with tied scores. Track wins, shared credit and the board total.",
  "action": "Compare pairs",
  "theme": "plum",
  "fields": [
    {
      "id": "scores",
      "label": "Comparable scores",
      "help": "Pair ID and signed score for one board, all from the same direction. Enter at least two comparable results.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "scores": "North1 100\nNorth2 100\nNorth3 -50\nNorth4 200"
  },
  solve
};
