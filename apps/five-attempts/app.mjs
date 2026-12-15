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
function solve({rounds}) {
  const rows=lines(rounds).map(s=>{
    const [id,...runs]=fields(s,6);
    const ranked=runs.map((x,i)=>{
      if(x==='DNF')return [Infinity,i+1];
      requireThat(/^\d{1,3}(?:\.\d{1,2})?$/.test(x),'Use final seconds or DNF for '+label(id)+'.');
      return [Math.round(number(x,.01,599.99)*100),i+1];
    }).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const middle=ranked.slice(1,4);
    const total=middle.reduce((a,b)=>a+b[0],0);
    const avg=Number.isFinite(total)?(Math.round(total/3)/100).toFixed(2):'DNF';
    const drop=([time,i])=>'#'+i+' ('+(Number.isFinite(time)?(time/100).toFixed(2):'DNF')+')';
    return [label(id),drop(ranked[0]),drop(ranked[4]),middle.map(x=>x[1]).sort().join(', '),avg];
  });
  unique(rows.map(r=>r[0]));
  return result(rows.filter(r=>r[4]!=='DNF').length+' of '+rows.length+' rounds have a timed average.','Remove one best and one worst. Two or more unfinished attempts yield DNF. Equal times break by attempt number for display. Times are rounded to hundredths after averaging.',['Round','Best removed','Worst removed','Kept attempts','Average s'],rows);
}

export const app = {
  "slug": "five-attempts",
  "title": "Five attempts",
  "description": "Audit a timed round of five attempts. See which results drop out and whether a valid trimmed average remains.",
  "action": "Review rounds",
  "theme": "blue",
  "fields": [
    {
      "id": "rounds",
      "label": "Round results",
      "help": "One ID and five final times in seconds, separated by spaces. Use DNF for an unfinished attempt. Include penalties first. Up to two decimal places, below 600 seconds.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "rounds": "heat1 9 8 DNF 10 12\nheat2 8 8 9 10 10\nheat3 5 DNF 6 DNF 8"
  },
  solve
};
