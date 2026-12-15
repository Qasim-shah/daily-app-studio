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

function unique(items) { requireThat(new Set(items).size===items.length,'Remove the repeated identifier or entry.'); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({source,angle,phase,rates}) {
  const fps=number(source,.01,10000),a=number(angle,0,360),p=number(phase,-3600,3600);
  const values=lines(rates).map(s=>number(s,.01,10000));unique(values);
  const rows=values.map(v=>[v,round(v*a/fps),round(v*p/fps),round(1000/v),v*a>360*fps+1e-9?'Over one frame':'Fits duration']);
  return result(round(1000*a/(360*fps))+' ms exposure.','Opens at '+round(1000*p/(360*fps))+' ms and closes at '+round(1000*(p+a)/(360*fps))+' ms. The check limits duration only. Confirm the allowed phase in your compositor.',['FPS','Angle °','Phase °','Frame ms','Duration check'],rows);
}

export const app = {
  "slug": "shutter-window",
  "title": "Shutter window",
  "description": "Convert a motion blur interval and its phase to new frame rates without changing the exposure time.",
  "action": "Compare shutters",
  "theme": "plum",
  "fields": [
    {
      "id": "source",
      "label": "Source fps",
      "help": "Decimal frames per second."
    },
    {
      "id": "angle",
      "label": "Shutter angle",
      "help": "Degrees from 0 to 360."
    },
    {
      "id": "phase",
      "label": "Opening phase",
      "help": "Signed degrees relative to the frame time."
    },
    {
      "id": "rates",
      "label": "Destination rates",
      "help": "One fps value per line.",
      "kind": "area",
      "rows": 4,
      "file": ".txt"
    }
  ],
  "sample": {
    "source": "24",
    "angle": "180",
    "phase": "-90",
    "rates": "25\n30\n48\n60"
  },
  solve
};
