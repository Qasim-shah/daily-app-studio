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

function result(summary,note,columns,rows,extra={}) { return {summary,note,columns,rows,...extra}; }
function solve({frames}) {
  const games=lines(frames,10).map(s=>s.split(/\s+/).map(x=>whole(x,0,10)));
  let running=0,settled=0;
  const rows=games.map((rolls,i)=>{
    const [a,b,c]=rolls,tenth=i===9;
    requireThat(rolls.length<=(tenth?3:a===10?1:2),'Too many rolls in frame '+(i+1)+'.');
    if(a!==10&&b!==undefined)requireThat(a+b<=10,'More pins than remain in frame '+(i+1)+'.');
    let need=0,bonus=0;
    if(tenth){
      const extra=a===10||a+b===10;
      if(c!==undefined){
        requireThat(extra,'No bonus roll after an open tenth frame.');
        requireThat(a!==10||b===10||b+c<=10,'Check the remaining pins after the first bonus roll.');
      }
      need=(extra?3:2)-rolls.length;
    }else if(a<10&&b===undefined){
      requireThat(i===games.length-1,'Finish frame '+(i+1)+' before starting another.');
      need=1;
    }else{
      const entitled=a===10?2:a+b===10?1:0;
      const upcoming=games.slice(i+1).flat().slice(0,entitled);
      need=entitled-upcoming.length;bonus=upcoming.reduce((x,y)=>x+y,0);
    }
    const score=rolls.reduce((x,y)=>x+y,0)+bonus;
    if(!need){running+=score;settled++;}
    return [i+1,rolls.join(' '),need?'Await '+need:'Settled',need?'—':score,need?'—':running];
  });
  return result((settled===10?'Final score ':'Settled total ')+running+' · '+settled+' complete.','A strike uses the next two rolls and a spare uses one. A pending frame has no fixed total yet. Enter actual pins credited after any corrections.',['Frame','Pins','Status','Points','Running'],rows);
}

export const app = {
  "slug": "bowling-bonuses",
  "title": "Bowling bonuses",
  "description": "Score a ten-pin game in progress. Separate settled totals from frames still waiting for bonus rolls.",
  "action": "Score frames",
  "theme": "earth",
  "fields": [
    {
      "id": "frames",
      "label": "Pins by frame",
      "help": "One frame per line, in order. Use whole pin counts separated by spaces. A strike is 10. Include tenth-frame bonus rolls on the tenth line. Only the last frame may be incomplete.",
      "kind": "area",
      "rows": 5,
      "file": ".txt"
    }
  ],
  "sample": {
    "frames": "10\n10\n4 5\n8 2\n10"
  },
  solve
};
