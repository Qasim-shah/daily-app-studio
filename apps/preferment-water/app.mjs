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
function solve({added,mix,targets}) {
  const fresh=number(added,0,1e7),ids=[];let flour=fresh,water=0;
  for(const line of lines(mix,100)){
    const [id,f,w]=fields(line,3);ids.push(label(id));
    flour+=number(f,0,1e7);water+=number(w,0,1e7);
  }
  unique(ids);requireThat(flour>0,'Include a positive amount of flour.');
  const values=lines(targets,100).map(s=>number(s,.01,300));unique(values);
  const rows=values.map(t=>{
    const total=flour*t/100,delta=round(total-water,6);
    return [t,round(total,3),delta<0?'—':round(delta,3),delta<0?round(-delta,3):0,delta<0?'Reformulate':'Add water'];
  });
  return result(round(flour,3)+' g total flour · '+round(water,3)+' g water already present.','Hydration is water mass divided by all flour mass. Excess water means the target needs a change in formula. Includes only the flour and water entered. Results are in grams.',['Target %','Total water','Add','Excess','Next step'],rows);
}

export const app = {
  "slug": "preferment-water",
  "title": "Preferment water",
  "description": "Calculate how much water to add after counting the flour and water already in a starter or preferment.",
  "action": "Balance dough",
  "theme": "plum",
  "fields": [
    {
      "id": "added",
      "label": "Fresh flour in grams",
      "help": "Exclude the flour in the preferment."
    },
    {
      "id": "mix",
      "label": "Preferment components",
      "help": "Name, flour grams and water grams per line. Enter plain 0 0 for a straight dough.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "targets",
      "label": "Hydration targets in percent",
      "help": "One target per line. Use 70 for 70 percent.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "added": "800",
    "mix": "starter 100 120\nsponge 100 80",
    "targets": "65\n70\n75"
  },
  solve
};
