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

function label(s) {
  requireThat(/^[\p{L}\p{N}][\p{L}\p{N}_.:-]{0,63}$/u.test(s),'Use short identifiers without spaces, starting with a letter or digit.');
  return s;
}

function unique(items) { requireThat(new Set(items).size===items.length,'Remove the repeated identifier or entry.'); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({bounds,percent,workers}) {
  const edges=bounds.trim().split(/\s+/).map(s=>number(s,0)),p=whole(percent,1,100);
  requireThat(edges.length<=100&&edges.every((x,i)=>!i||x>edges[i-1]),'Use up to 100 strictly increasing limits.');
  const sums=Array(edges.length+1).fill(0),ids=[];
  for(const line of lines(workers)){
    const [id,...values]=fields(line,sums.length+1);ids.push(label(id));
    const nums=values.map(x=>whole(x));
    requireThat(nums.every((x,i)=>!i||x>=nums[i-1]),'Counters must be cumulative on '+id+'.');
    nums.forEach((x,i)=>sums[i]+=x);
  }
  unique(ids);const total=sums.at(-1);requireThat(total>0,'No observations to pool.');
  const rank=Math.ceil(total*p/100),k=sums.findIndex(x=>x>=rank);
  const rows=sums.map((s,i)=>[i?'Over '+edges[i-1]:'From 0',edges[i]??'Unbounded',s-(sums[i-1]||0),s,i===k?'Contains P'+p:'—']);
  return result('P'+p+(k===edges.length?' exceeds '+edges.at(-1):' is at most '+edges[k])+' ms.','Nearest rank '+rank+' of '+total+'. Upper limits are inclusive. The observations inside a bucket are unknown. Use interval counts after accounting for counter resets.',['Lower ms','Upper ms','In bucket','Cumulative','Rank'],rows);
}

export const app = {
  "slug": "pooled-buckets",
  "title": "Pooled buckets",
  "description": "Recover percentile bounds from cumulative latency histograms across workers, including overflow.",
  "action": "Pool histograms",
  "theme": "blue",
  "fields": [
    {
      "id": "bounds",
      "label": "Finite upper limits in ms",
      "help": "Space-separated values in strictly increasing order."
    },
    {
      "id": "percent",
      "label": "Percentile",
      "help": "Whole percent from 1 to 100."
    },
    {
      "id": "workers",
      "label": "Cumulative counters",
      "help": "Worker ID followed by one count per limit and a final total including overflow. Use one common observation window.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "bounds": "10 50",
    "percent": "95",
    "workers": "worker1 90 99 100\nworker2 0 1 10"
  },
  solve
};
