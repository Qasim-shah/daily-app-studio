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
function solve({codes,scans,expected}) {
  const table=new Map(),items=new Map();
  for(const line of lines(codes)){
    const [code,id,n]=fields(line,3);requireThat(!table.has(label(code)),'Repeated packaging code.');
    table.set(code,[label(id),whole(n,1,1000000)]);
  }
  for(const line of lines(expected)){
    const [id,n]=fields(line,2);requireThat(!items.has(label(id)),'Repeated expected SKU.');
    items.set(id,{expected:whole(n),units:0,hits:0});
  }
  for(const code of lines(scans,10000)){
    requireThat(table.has(code),'Unknown code '+label(code)+'. Complete the key before reconciling.');
    const [id,n]=table.get(code),stock=items.get(id);
    requireThat(stock,'Confirm the expected quantity for '+id+'.');
    stock.units+=n;stock.hits++;
  }
  const rows=[...items].map(([id,t])=>[id,t.hits,t.units,t.expected,t.units-t.expected,t.units===t.expected?'Matches':t.units>t.expected?'Over':'Short']);
  return result(rows.filter(r=>r[4]!==0).length+' of '+rows.length+' SKUs differ.','Delta is scanned units minus expected pieces. Check packaging factors and accidental repeat scans before adjusting inventory. No stock records are changed.',['SKU','Scans','Pieces','Expected','Delta','Review'],rows);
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
    }
  ],
  "sample": {
    "codes": "00123 Pen 12\n00124 Pen 1\n00412 Pad 6",
    "scans": "00123\n00124\n00124\n00412",
    "expected": "Pen 15\nPad 6\nCard 3"
  },
  solve
};
