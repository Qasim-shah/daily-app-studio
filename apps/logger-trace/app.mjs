function requireThat(ok,message) { if (!ok) throw new Error(message); }

function lines(s,max=1000) {
  const values=s.trim().split(/\r?\n/).map(x=>x.trim());
  requireThat(values.length<=max && values.every(x=>x && x.length<=4096),'Use 1 to '+max+' nonempty lines, up to 4096 characters each.');
  return values;
}

function label(s) {
  requireThat(/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,63}$/u.test(s),'Use short identifiers without spaces, starting with a letter or digit.');
  return s;
}

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({name,config}) {
  function path(s){
    requireThat(s==='-'||/^[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*$/.test(s)&&s.length<=180,'Use a dotted logger path or a dash for root.');
    return s;
  }
  const bindings=new Map();
  for(const line of lines(config)){
    const [key,mode,...targets]=line.split(/\s+/);
    requireThat(!bindings.has(path(key))&&['pass','stop'].includes(mode),'Each logger needs one binding with pass or stop.');
    bindings.set(key,{mode,targets:targets.map(s=>label(s))});
  }
  let key=path(name.trim());const counts=new Map(),steps=[];
  for(;;){
    const {mode,targets}=bindings.get(key)??{mode:'pass',targets:[]};
    if(!targets.length)steps.push([key,'—',key==='-'?'root':mode]);
    for(const dest of targets){
      counts.set(dest,(counts.get(dest)||0)+1);
      steps.push([key,dest,key==='-'?'root':mode]);
    }
    if(key==='-'||mode==='stop')break;
    key=key.includes('.')?key.slice(0,key.lastIndexOf('.')):'-';
  }
  const rows=steps.map(([source,sink,mode])=>[source,sink,mode,counts.get(sink)||0,counts.get(sink)>1?'Duplicate':sink==='—'?'No binding':'Single']);
  return result('Repeated destinations '+[...counts.values()].filter(x=>x>1).length+' · Total bindings '+[...counts.values()].reduce((a,b)=>a+b,0),'Unlisted loggers forward to the parent. Stop includes the current handlers. This is a routing check before any per-handler levels, filters or retries.',['Logger','Destination','Action','Copies','Review'],rows);
}

export const app = {
  "slug": "logger-trace",
  "title": "Logger trace",
  "description": "Trace one event through parent loggers and identify output destinations that would receive it more than once.",
  "action": "Trace event",
  "theme": "plum",
  "fields": [
    {
      "id": "name",
      "label": "Origin logger",
      "help": "Use a dotted name such as service.jobs or a dash for the root."
    },
    {
      "id": "config",
      "label": "Logger bindings",
      "help": "One line per logger. Enter name, pass or stop, then zero or more destination IDs. A dash names the root. Use synthetic IDs.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "name": "service.jobs.worker",
    "config": "service.jobs.worker pass audit\nservice.jobs pass console\nservice pass\n- stop console audit"
  },
  solve
};
