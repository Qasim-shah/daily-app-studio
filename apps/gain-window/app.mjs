function requireThat(ok,message) { if (!ok) throw new Error(message); }

function number(raw,min=-1e9,max=1e9,integer=false) {
  const s=String(raw).trim(), n=Number(s);
  requireThat(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && s.length<=24 && Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isSafeInteger(n)), 'Enter '+(integer?'a whole number':'a number')+' from '+min+' to '+max+'. Check “'+s.slice(0,32)+'”.');
  return n;
}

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
function solve({goal,margin,limit,mixes}) {
  function tenths(s) {
    const n=number(s,-200,200)*10;
    requireThat(Number.isInteger(n),'Use at most one decimal place.');return n;
  }
  const t=tenths(goal),m=tenths(margin),p=tenths(limit);
  requireThat(m>=0,'Tolerance must be nonnegative.');
  const rows=lines(mixes).map(line=>{
    const [id,a,b]=fields(line,3),l=tenths(a),peak=tenths(b);
    const low=t-m-l,high=Math.min(t+m-l,p-peak),gain=Math.min(t-l,high);
    return low>high?[label(id),low/10,high/10,'Revisit dynamics','—','—']:[label(id),low/10,high/10,gain/10,(l+gain)/10,(peak+gain)/10];
  });
  unique(rows.map(r=>r[0]));
  return result(rows.filter(r=>r[3]!=='Revisit dynamics').length+' of '+rows.length+' fit with fixed gain.','The recommended gain gets closest to target. A minimum above the maximum leaves no solution. Remeasure processed audio since gating and encoding can change the result.',['Mix','Min dB','Max dB','Gain dB','Est. LUFS','Est. dBTP'],rows);
}

export const app = {
  "slug": "gain-window",
  "title": "Gain window",
  "description": "Find a constant gain that satisfies a loudness range and true peak limit, or show which mixes need another pass.",
  "action": "Test fixed gain",
  "theme": "blue",
  "fields": [
    {
      "id": "goal",
      "label": "Target LUFS",
      "help": "Integrated loudness in tenths or whole units."
    },
    {
      "id": "margin",
      "label": "Tolerance in LU",
      "help": "Allowed deviation on either side."
    },
    {
      "id": "limit",
      "label": "True peak limit in dBTP",
      "help": "Maximum after gain."
    },
    {
      "id": "mixes",
      "label": "Measurements",
      "help": "One ID, integrated LUFS and true peak dBTP per line. Use at most one decimal place.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "goal": "-16",
    "margin": "1",
    "limit": "-1",
    "mixes": "intro -21 -5\nscene -22 -2\noutro -15 -0.5"
  },
  solve
};
