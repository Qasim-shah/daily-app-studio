export function solve({ballots}) {
  const input=ballots.split(/\r?\n/).filter(line=>line.trim()).map(line=>line.split('>').map(s=>s.trim()));
  if (!input.length||input.length>1000||input.some(row=>row.some(value=>!value)||new Set(row).size!==row.length)) {
    throw new Error('Use up to 1,000 nonempty ballots with no repeated choice on a ballot.');
  }
  const active=new Set(input.flat());
  if (active.size<2||active.size>20) throw new Error('Use 2 to 20 distinct choices.');
  const rows=[];
  let summary='';
  for (let round=1;active.size;round++) {
    const votes=new Map([...active].map(name=>[name,0]));
    let exhausted=0;
    for (const ballot of input) {
      const pick=ballot.find(name=>active.has(name));
      if (pick) votes.set(pick,votes.get(pick)+1); else exhausted++;
    }
    const ranked=[...votes].sort((a,b)=>b[1]-a[1]);
    const winner=ranked[0][1]>(input.length-exhausted)/2?ranked[0][0]:null;
    const lowest=ranked.filter(([,votes])=>votes===ranked.at(-1)[1]);
    const dropped=!winner&&lowest.length===1?lowest[0][0]:null;
    ranked.forEach(([name,votes])=>rows.push([round,name,votes,name===winner?'Winner':name===dropped?'Eliminated':'Active']));
    if (exhausted) rows.push([round,'Unallocated ballots',exhausted,'Exhausted']);
    if (winner) { summary=winner+' wins in round '+round; break; }
    if (!dropped) {summary='Tie for elimination in round '+round; break;}
    active.delete(dropped);
  }
  return {summary,note:'A winner needs a majority of active ballots. Counting stops if several options tie for last place.',
    columns:['Round','Choice','Votes','Status'],rows};
}

export const app = { ...{
  "slug": "choice-runoff",
  "title": "Choice Runoff",
  "theme": "blue",
  "action": "Count ranked ballots",
  "description": "Count rankings for an informal group choice and follow how ballots transfer each round.",
  "fields": [
    {
      "id": "ballots",
      "label": "Ranked ballots",
      "kind": "area",
      "file": ".txt",
      "help": "One ballot per line. Use > between choices from most to least preferred."
    }
  ],
  "sample": {
    "ballots": "Park > Museum > Cafe\nPark > Cafe > Museum\nMuseum > Cafe > Park\nMuseum > Park > Cafe\nCafe > Park > Museum"
  }
}, solve };
