function requireThat(ok,message) { if (!ok) throw new Error(message); }

function number(raw,min=-1e9,max=1e9,integer=false) {
  const s=String(raw).trim(), n=Number(s);
  requireThat(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && s.length<=24 && Number.isFinite(n) && n>=min && n<=max && (!integer || Number.isSafeInteger(n)), 'Enter '+(integer?'a whole number':'a number')+' from '+min+' to '+max+'. Check “'+s.slice(0,32)+'”.');
  return n;
}

function whole(s,min=0,max=1e9) { return number(s,min,max,true); }

function round(n,digits=6) { return Number(n.toFixed(digits)); }

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({width,height,bytes,copies}) {
  let w=whole(width,1,65536),h=whole(height,1,65536),total=0;
  const b=whole(bytes,1,32),n=whole(copies,1,4096),rows=[],base=w*h*b*n;
  for(;;) {
    const size=w*h*b;
    total+=size*n;
    rows.push([rows.length,w,h,size,size*n,total]);
    if(w===1 && h===1)break;
    w=Math.max(1,Math.floor(w/2));h=Math.max(1,Math.floor(h/2));
  }
  return result(total+' bytes across '+rows.length+' levels.',round(100*(total/base-1),2)+'% above the base level. Assumes tightly packed uncompressed texels, with no alignment or driver overhead.',['Level','Width','Height','Bytes each','All copies','Running bytes'],rows);
}

export const app = {
  "slug": "mip-budget",
  "title": "Mip budget",
  "description": "Calculate the exact uncompressed payload of every texture level, including long narrow tails.",
  "action": "Budget levels",
  "theme": "earth",
  "fields": [
    {
      "id": "width",
      "label": "Width in pixels",
      "help": "Whole pixels, up to 65536."
    },
    {
      "id": "height",
      "label": "Height in pixels",
      "help": "Whole pixels, up to 65536."
    },
    {
      "id": "bytes",
      "label": "Bytes per texel",
      "help": "Use 4 for RGBA8 or 8 for RGBA16F."
    },
    {
      "id": "copies",
      "label": "Matching textures",
      "help": "Include each array layer or cube face once."
    }
  ],
  "sample": {
    "width": "8",
    "height": "1",
    "bytes": "4",
    "copies": "6"
  },
  solve
};
