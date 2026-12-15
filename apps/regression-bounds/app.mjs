function requireThat(ok,message) { if (!ok) throw new Error(message); }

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
function solve({log}) {
  const data=lines(log).map(s=>fields(s,2));
  unique(data.map(r=>label(r[0])));
  const states=data.map(r=>r[1]);requireThat(states.every(x=>['P','F','?'].includes(x)),'States must be P, F or ?.');
  const a=states.lastIndexOf('P')+1,b=states.indexOf('F');
  requireThat(b>=0,'Supply an observed failure to establish an upper bound.');
  requireThat(a<=b,'A pass follows a failure. Check for flaky tests or multiple transitions.');
  const mid=Math.floor((a+b-1)/2);
  const rows=data.map(([id,state],i)=>[i,id,state,i<a?'Earlier':i>b?'Later':a===b?'Only candidate':i===mid?'Retest first':'Candidate']);
  return result((b-a+1)+' possible positions in this log.','Assumes a single change from passing to failing. '+(a===0?'There is no passing baseline. Failure may predate the log.':a===b?'The boundary is adjacent. Confirm the result independently.':'The suggested unknown splits the remaining candidates as evenly as possible.'),['Index','Revision','State','Review'],rows);
}

export const app = {
  "slug": "regression-bounds",
  "title": "Regression bounds",
  "description": "Narrow a first failure across skipped revisions and choose a useful midpoint to retest.",
  "action": "Bound failure",
  "theme": "earth",
  "fields": [
    {
      "id": "log",
      "label": "Revision history",
      "help": "One revision ID and state per line, oldest first. Use P for pass, F for fail and ? for unknown.",
      "kind": "area",
      "rows": 6,
      "file": ".txt"
    }
  ],
  "sample": {
    "log": "r08 P\nr09 P\nr10 ?\nr11 ?\nr12 F\nr13 F"
  },
  solve
};
