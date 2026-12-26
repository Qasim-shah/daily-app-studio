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

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
export function solve({codes,scans,expected,view}) {
  const table=new Map(),items=new Map();
  for(const line of lines(codes)){
    const [code,id,n]=fields(line,3);requireThat(!table.has(label(code)),'Repeated packaging code.');
    table.set(code,[label(id),whole(n,1,1000000)]);
  }
  for(const line of lines(expected)){
    const [id,n]=fields(line,2);requireThat(!items.has(label(id)),'Repeated expected SKU.');
    items.set(id,{expected:whole(n),units:0,hits:0});
  }
  const history = new Map();
  for(const [index,code] of lines(scans,10000).entries()){
    requireThat(table.has(code),'Unknown code '+label(code)+'. Complete the key before reconciling.');
    const [id,n]=table.get(code),stock=items.get(id);
    requireThat(stock,'Confirm the expected quantity for '+id+'.');
    stock.units+=n;stock.hits++;
    if (!history.has(id)) history.set(id,[]);
    history.get(id).push([index+1,code,n,stock.units]);
  }
  const rows=[...items].map(([id,t])=>[id,t.hits,t.units,t.expected,t.units-t.expected,t.units===t.expected?'Matches':t.units>t.expected?'Over':'Short']);
  const exceptions = rows.filter(row=>row[4]!==0);
  const plan = {
    facts:[['Matched',rows.length-exceptions.length],['Short',rows.filter(r=>r[4]<0).length],['Over',rows.filter(r=>r[4]>0).length]],
    advice:exceptions.length ? 'Trace the scan numbers for ' + exceptions[0][0] + ' before recounting. Repeated codes may be intentional.' : 'All counts match. No recounts suggested.'
  };
  if (view === 'detail') {
    const trace = [];
    for (const [id,,,expected,delta] of exceptions) {
      for (const [line,code,units,running] of history.get(id) ?? [['','No scans',0,0]]) {
        trace.push([id,line,code,units,running,expected,delta]);
      }
    }
    return {plan,summary:exceptions.length+' SKUs to recount',note:'Grouped by SKU. Scan numbers refer to your original stream. Final delta includes all scans.',
      columns:['SKU','Scan number','Code','Added','Running pieces','Expected','Final delta'],rows:trace};
  }
  return result(rows.filter(r=>r[4]!==0).length+' of '+rows.length+' SKUs differ.','Delta is scanned units minus expected pieces. Check packaging factors and accidental repeat scans before adjusting inventory. No stock records are changed.',['SKU','Scans','Pieces','Expected','Delta','Review'],rows,{plan});
}

export const app = {
  "slug": "carton-scans",
  "title": "Carton scans",
  "description": "Translate case, pack and loose-unit scans into item quantities, then reconcile against expected units.",
  "action": "Reconcile scans",
  "theme": "ink",
  "fields": [
    {
      "id": "codes",
      "label": "Packaging key",
      "help": "One barcode, SKU and units per scan per line. Keep any leading zeros.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "scans",
      "label": "Scan stream",
      "help": "One scanned code per line. Each repeat counts as a separate physical scan.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {
      "id": "expected",
      "label": "Expected pieces",
      "help": "One SKU and expected unit count per line. Include zero for unexpected items.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    },
    {id:'view',label:'Reconciliation',initial:'all',options:[['all','All SKUs'],['detail','Trace discrepancies']]}
  ],
  "sample": {
    "codes": "00123 Pen 12\n00124 Pen 1\n00412 Pad 6",
    "scans": "00123\n00124\n00124\n00412",
    "expected": "Pen 15\nPad 6\nCard 3"
  },
  solve
};
