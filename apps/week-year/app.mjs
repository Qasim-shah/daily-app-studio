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

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({entries}) {
  const day=86400000,totals=new Map(),format=ms=>new Date(ms).toISOString().slice(0,10);
  for(const line of lines(entries,5000)){
    const [s,v]=fields(line,2),ms=Date.parse(s+'T00:00:00Z');
    requireThat(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(ms)&&format(ms)===s&&s>='1000-01-01'&&s<'9999-01-01','Check the date. Use years 1000 to 9998.');
    const mon=ms-((new Date(ms).getUTCDay()+6)%7)*day;
    if(!totals.has(mon))totals.set(mon,{units:0,dates:new Set(),count:0});
    const r=totals.get(mon);r.units+=whole(v);r.count++;r.dates.add(s);
  }
  const rows=[...totals.keys()].sort((a,b)=>a-b).map(mon=>{
    const year=new Date(mon+3*day).getUTCFullYear();
    const week=1+Math.floor((mon+3*day-Date.UTC(year,0,1))/(7*day));
    const r=totals.get(mon);
    return [year+'-W'+String(week).padStart(2,'0'),format(mon),format(mon+6*day),r.dates.size,r.count,r.units];
  });
  return result(rows.length+' reporting weeks · '+rows.reduce((t,r)=>t+r[5],0)+' units.','The Thursday determines the week year. Check the distinct day count for partial weeks and the entry count for repeated dates. Missing days are never filled.',['ISO week','Monday','Sunday','Days','Entries','Units'],rows);
}

export const app = {
  "slug": "week-year",
  "title": "Week year",
  "description": "Combine dated units into ISO weeks without splitting a Monday-to-Sunday run at New Year.",
  "action": "Group weeks",
  "theme": "plum",
  "fields": [
    {
      "id": "entries",
      "label": "Daily entries",
      "help": "YYYY-MM-DD and whole units per line. Repeat dates are summed. Use dates in one reporting time zone.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "entries": "2020-12-31 7\n2021-01-01 4\n2021-01-04 5\n2024-12-30 3"
  },
  solve
};
