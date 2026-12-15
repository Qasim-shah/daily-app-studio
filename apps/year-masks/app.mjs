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
function solve({window,dates}) {
  const [a,b]=fields(window,2);
  requireThat(/^\d{4}$/.test(a)&&/^\d{4}$/.test(b)&&a<=b,'Enter two ordered four-digit years.');
  const rows=lines(dates).map(line=>{
    const [id,s]=fields(line,2);
    requireThat(/^\d{2}(?:\d\d|\dX|XX)$/.test(s),'Unsupported year on '+label(id)+'. Use trailing uppercase X only.');
    const lo=s.replaceAll('X','0'),hi=s.replaceAll('X','9');
    const state=hi<a||lo>b?'Outside':a<=lo&&hi<=b?'Certain':'Possible';
    const overlap=state==='Outside'?'—':(a>lo?a:lo)+'–'+(b<hi?b:hi);
    return [label(id),s,lo,hi,state,overlap];
  });
  unique(rows.map(r=>r[0]));
  return result(rows.filter(r=>r[4]==='Certain').length+' certain · '+rows.filter(r=>r[4]==='Possible').length+' possible.','Certain means the entire year range fits. Review partial matches against the source record. This filter accepts only the year forms shown.',['ID','Original','Earliest','Latest','Match','Overlap'],rows);
}

export const app = {
  "slug": "year-masks",
  "title": "Year masks",
  "description": "Search an archive without treating a masked decade or century as a single exact year.",
  "action": "Classify dates",
  "theme": "earth",
  "fields": [
    {
      "id": "window",
      "label": "Inclusive year range",
      "help": "Two four-digit years separated by a space."
    },
    {
      "id": "dates",
      "label": "Record dates",
      "help": "One ID and year per line. Supports four digits or the trailing masks 198X and 19XX.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "window": "1985 1990",
    "dates": "item1 198X\nitem2 1990\nitem3 197X\nitem4 19XX"
  },
  solve
};
