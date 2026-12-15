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
function solve({bounds,inventory}) {
  const [start,end]=fields(bounds,2).map(s=>whole(s));
  requireThat(end>=start&&end-start<100000,'Check the order and length of the frame range.');
  const sizes=new Map();
  for(const entry of lines(inventory,100000)){
    const [key,size]=fields(entry,2),id=whole(key,start,end);
    requireThat(!sizes.has(id),'Frame '+id+' has two records.');
    sizes.set(id,whole(size,0,1e12));
  }
  let missing=0,empty=0;const rows=[];
  for(let f=start;f<=end;f++){
    const state=!sizes.has(f)?'Render missing':sizes.get(f)===0?'Inspect empty':'Present';
    if(state==='Render missing')missing++;if(state==='Inspect empty')empty++;
    const last=rows.at(-1);
    if(last && last[0]===state){last[2]=f;last[3]++;}
    else rows.push([state,f,f,1]);
  }
  return result('Missing frames '+missing+' · Empty files '+empty,'Ranges include both ends. Present means nonzero size only. Check that writers have finished before deciding what to rerender.',['Review','From','Through','Count'],rows);
}

export const app = {
  "slug": "render-restart",
  "title": "Render restart",
  "description": "Reconstruct a frame sequence from byte counts. Separate missing spans from empty placeholders before resuming.",
  "action": "Find render gaps",
  "theme": "berry",
  "fields": [
    {
      "id": "bounds",
      "label": "First and last frame",
      "help": "Two inclusive frame numbers, up to 100000 frames."
    },
    {
      "id": "inventory",
      "label": "Frame inventory",
      "help": "Frame number and byte count on each line. List only frames in range.",
      "kind": "area",
      "rows": 6,
      "file": ".txt"
    }
  ],
  "sample": {
    "bounds": "1 12",
    "inventory": "1 2146\n2 1956\n5 0\n6 2567\n10 78\n11 502"
  },
  solve
};
