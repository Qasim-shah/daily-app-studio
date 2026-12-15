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
function solve({target,models}) {
  const dims=fields(target,3).map(s=>number(s,.000001,1e7));
  const rows=lines(models).map(line=>{
    const [id,...data]=fields(line,4);
    const factors=data.map((s,i)=>dims[i]/1000/number(s,.000000001,1e7));
    const ratio=Math.max(...factors)/Math.min(...factors)-1;
    const scale=ratio>1e-6?'Check axes':factors.every(x=>Math.abs(x-1)<=1e-6)?'At scale':'Multiply by '+Number(factors[0].toPrecision(9));
    return [label(id),...factors.map(x=>Number(x.toPrecision(9))),round(ratio*100,7),scale];
  });
  unique(rows.map(r=>r[0]));
  return result(rows.filter(r=>r.at(-1)==='At scale').length+' of '+rows.length+' match the requested size.','Factor = target meters divided by exported meters. A common correction requires axis factors within one part per million. Check rotation and bounding boxes before rescaling.',['Variant','X factor','Y factor','Z factor','Spread %','Review'],rows);
}

export const app = {
  "slug": "model-scale",
  "title": "Model scale",
  "description": "Compare approved dimensions with exported 3D bounds. Separate uniform unit drift from changes in proportions.",
  "action": "Check axes",
  "theme": "berry",
  "fields": [
    {
      "id": "target",
      "label": "Approved X Y Z in mm",
      "help": "Three positive lengths in the same axis order as the export."
    },
    {
      "id": "models",
      "label": "Transformed bounds in meters",
      "help": "One line per variant. Enter ID followed by X Y Z lengths after world transforms.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "target": "100 200 50",
    "models": "proof 0.1 0.2 0.05\nmesh 100 200 50\nstretched 0.1 0.21 0.05"
  },
  solve
};
