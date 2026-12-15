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
function solve({names,matrix}) {
  const labels=names.trim().split(/\s+/).map(label);unique(labels);
  requireThat(labels.length>=3&&labels.length<=12,'Use between 3 and 12 factors.');
  const runs=lines(matrix,500).map(s=>fields(s,labels.length+1));
  unique(runs.map(r=>label(r[0])));
  const cols=labels.map((name,i)=>runs.map(row=>{
    const s=row[i+1];requireThat(s==='+'||s==='-','Use + or - for each factor.');return s==='+'?1:-1;
  }));
  requireThat(cols.every(c=>new Set(c).size===2),'Each factor needs both signs.');
  const rows=[];
  for(let i=0;i<cols.length;i++){
    const hits=[];
    const match=(name,signs)=>{
      const sign=signs[0]*cols[i][0];
      if(signs.every((x,j)=>x===cols[i][j]*sign))hits.push([labels[i],name,sign===1?'Identical':'Inverted']);
    };
    for(let j=0;j<cols.length;j++)if(i!==j){
      match(labels[j],cols[j]);
      for(let k=j+1;k<cols.length;k++)if(i!==k)match(labels[j]+' × '+labels[k],cols[j].map((x,a)=>x*cols[k][a]));
    }
    rows.push(...(hits.length?hits:[[labels[i],'—','No exact match']]));
  }
  return result(new Set(rows.filter(r=>r[1]!=='—').map(r=>r[0])).size+' of '+cols.length+' factors have exact aliases.','An exact alias prevents separating those effects from these runs alone. No match does not rule out partial correlation or other linear dependencies.',['Factor','Other term','Pattern'],rows);
}

export const app = {
  "slug": "factor-aliases",
  "title": "Factor aliases",
  "description": "Find two-level design columns that exactly match or invert another main effect or two-factor interaction.",
  "action": "Check aliases",
  "theme": "ink",
  "fields": [
    {
      "id": "names",
      "label": "Factor IDs",
      "help": "Three to twelve space-separated identifiers."
    },
    {
      "id": "matrix",
      "label": "Design rows",
      "help": "Run ID followed by one sign for each factor. Use + or - separated by spaces.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "names": "A B C",
    "matrix": "r1 - - +\nr2 - + -\nr3 + - -\nr4 + + +"
  },
  solve
};
