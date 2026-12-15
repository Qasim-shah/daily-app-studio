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
function solve({day,normal,exceptions,trips}) {
  function date(s) {
    const t=Date.parse(s+'T00:00:00Z');
    requireThat(/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s,'Check every service date.');
    return s;
  }
  date(day);
  const base=normal.trim()==='-'?[]:normal.trim().split(/\s+/).map(s=>label(s));unique(base);
  const active=new Set(base),seen=new Set(),actions=new Map();
  if(exceptions.trim()!=='-')for(const s of lines(exceptions)){
    const [id,d,code]=fields(s,3),key=label(id)+' '+date(d);
    requireThat(!seen.has(key)&&['1','2'].includes(code),'Check duplicate dates and codes for '+id+'.');seen.add(key);
    if(d!==day)continue;
    actions.set(id,code==='1'?(active.has(id)?'Already active':'Added'):(active.has(id)?'Removed':'Already absent'));
    if(code==='1')active.add(id);else active.delete(id);
  }
  const routes=new Map(),all=[];
  for(const s of lines(trips)){
    const [id,...list]=s.split(/\s+/);
    requireThat(list.length>0&&!routes.has(label(id))&&all.length+list.length<=10000,'Use one line per service with at least one trip, up to 10000 trips in total.');
    all.push(...list.map(x=>label(x)));routes.set(id,list);
  }
  unique(all);
  for(const id of active)requireThat(routes.has(id),'Missing trip list for '+id+'.');
  const rows=[];
  for(const id of new Set([...routes.keys(),...actions.keys()])){
    for(const trip of routes.get(id)||['—'])rows.push([day,id,trip,actions.get(id)||'Base schedule',active.has(id)?'Include':'Exclude']);
  }
  return result(rows.filter(r=>r[4]==='Include').length+' trips on '+day+'.','The base roster must already reflect the weekday and date range. Filter by Include for the planned trip list. No live disruptions or partial trips are inferred.',['Service date','Service','Trip','Reason','Print'],rows);
}

export const app = {
  "slug": "service-exceptions",
  "title": "Service exceptions",
  "description": "Apply single-day additions and cancellations to a base transit service roster before preparing a trip list.",
  "action": "Resolve service",
  "theme": "ink",
  "fields": [
    {
      "id": "day",
      "label": "Service date",
      "help": "Use YYYY-MM-DD for the agency service day."
    },
    {
      "id": "normal",
      "label": "Normal service IDs",
      "help": "Space-separated IDs for the base schedule on that date. Enter a dash for none."
    },
    {
      "id": "exceptions",
      "label": "Dated exceptions",
      "help": "Service ID, date and code per line. 1 adds service and 2 removes it. Use a dash for none.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "trips",
      "label": "Trip assignments",
      "help": "One service ID followed by its trip IDs per line. Each trip may appear once.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "day": "2026-12-25",
    "normal": "weekday shuttle",
    "exceptions": "weekday 2026-12-25 2\nholiday 2026-12-25 1\nshuttle 2026-12-26 2",
    "trips": "weekday t01 t02\nholiday h01 h02\nshuttle s01"
  },
  solve
};
