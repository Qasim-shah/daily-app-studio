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

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({times}) {
  const data=lines(times);
  requireThat(data.length===4,'Enter all four checkpoints.');
  let previous=0,total=0,mismatches=0;
  const seconds=t=>(t/100).toFixed(2);
  const rows=data.map((s,i)=>{
    const [at,split]=fields(s,2).map(x=>{
      requireThat(/^\d+(?:\.\d{1,2})?$/.test(x),'Use decimal seconds with at most two places.');
      return Math.round(100*number(x,.01,86400));
    });
    requireThat(at>previous,'Check the order of the cumulative clock on leg '+(i+1)+'.');
    const leg=at-previous;
    total+=split;previous=at;if(leg!==split)mismatches++;
    return [i+1,seconds(at),seconds(leg),seconds(split),seconds(split-leg),leg===split?'Matches':'Check split'];
  });
  return result('Legs to check '+mismatches+' · Finish difference '+seconds(total-previous)+' s.','Differences are reported minus derived. A zero total can conceal opposite errors. Confirm the timing source before changing a result.',['Leg','Clock s','Derived s','Reported s','Delta s','Review'],rows);
}

export const app = {
  "slug": "relay-splits",
  "title": "Relay splits",
  "description": "Reconcile four cumulative checkpoints against reported leg times and catch errors that cancel at the finish.",
  "action": "Reconcile splits",
  "theme": "blue",
  "fields": [
    {
      "id": "times",
      "label": "Relay checkpoints",
      "help": "Four lines in race order. Enter cumulative seconds then reported leg seconds, with up to two decimal places.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "times": "28.00 28.00\n55.00 26.00\n82.00 28.00\n110.00 28.00"
  },
  solve
};
