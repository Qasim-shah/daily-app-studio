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
function solve({profile,paths}) {
  const costs=new Map();
  for(const line of lines(profile)){
    const [id,u,l]=fields(line,3);requireThat(!costs.has(id),'Repeated material.');
    costs.set(label(id),[number(u,0,1e6),number(l,0,1e6)]);
  }
  const plans=lines(paths,100).map(line=>{
    const [id,...seq]=line.split(/\s+/);
    requireThat(seq.length>=1&&seq.length<=100&&seq.every(s=>costs.has(s)),'Use 1 to 100 known materials after each path name.');
    let total=0;const audit=[];
    for(let i=1;i<seq.length;i++){
      const a=seq[i-1],b=seq[i];if(a===b)continue;
      const amount=costs.get(a)[0]+costs.get(b)[1];total+=amount;
      audit.push([label(id),i+1,a,b,round(amount),round(total)]);
    }
    if(!audit.length)audit.push([label(id),1,seq[0],seq[0],0,0]);
    return {id,total:round(total),audit};
  });
  unique(plans.map(p=>p.id));plans.sort((a,b)=>a.total-b.total);
  const best=plans.filter(p=>p.total===plans[0].total);
  return result('Lowest volume '+plans[0].total+' mm³. Tied paths '+best.length+'.','Sorted by total. Each change uses outgoing unload plus incoming load. Only compare feasible paths for equivalent work. Excludes startup and other waste.',['Path','Step','From','To','Change mm³','Running mm³'],plans.flatMap(p=>p.audit));
}

export const app = {
  "slug": "purge-paths",
  "title": "Purge paths",
  "description": "Compare directional tool changes across print sequences and trace where each purge volume comes from.",
  "action": "Compare paths",
  "theme": "ink",
  "fields": [
    {
      "id": "profile",
      "label": "Material profiles",
      "help": "Material ID, unload mm³ and load mm³. One per line.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "paths",
      "label": "Candidate sequences",
      "help": "Path name followed by the material IDs in order. Separate entries with spaces.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "profile": "Dark 80 10\nLight 5 70\nBlue 15 20",
    "paths": "layerA Dark Dark Light Blue\nlayerB Blue Light Dark"
  },
  solve
};
