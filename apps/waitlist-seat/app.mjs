import {csvRows} from './common.mjs';
export function solve({input,spots,mode,report}) {
  const open=Number(spots);
  if (!/^\d+$/.test(spots)||!Number.isInteger(open)||open<1||open>100000) throw new Error('Enter an available seat count from 1 to 100,000.');
  const groups=csvRows(input);
  const seen=new Set();
  let remaining=open,waiting=0,hold=false;
  const rows=groups.map(([raw,size,...extra],index)=>{
    const name=raw.trim(),members=Number(size);
    if (!name||seen.has(name)||extra.length||!Number.isInteger(members)||members<1||members>100_000) throw new Error('Give each group a unique name and a positive whole party size.');
    seen.add(name);
    let result='Offer seats';
    if (hold||members>remaining) {result='Waitlisted';waiting++;if (mode==='stop') hold=true;}
    else remaining-=members;
    return [index+1,name,members,result];
  });
  // Compare both policies from the original queue without changing the chosen allocation.
  let strict = open, flexible = open, stopped = false, different = 0;
  const compare = rows.map(([position, name, size]) => {
    if (size > strict) stopped = true;
    const fits = size <= flexible;
    if (!stopped) strict -= size;
    if (fits) flexible -= size;
    if (stopped && fits) different++;
    return [position, name, size, stopped ? 'Wait' : 'Offer', fits ? 'Offer' : 'Wait',
      stopped && fits ? 'Changes' : 'Same'];
  });
  const plan = {
    facts: [['Queue order seats', open - strict], ['Skip-ahead seats', open - flexible], ['Groups affected', different]],
    advice: 'Queue order pauses at the first party that cannot fit. Skip-ahead considers later parties. Both policies keep groups together.'
  };
  if (report === 'detail') return {
    plan, summary: (strict - flexible) + (strict - flexible === 1 ? ' extra seat' : ' extra seats') + ' used by skipping ahead',
    note: 'This comparison is a simulation. Use the allocation report for your chosen policy.',
    columns: ['Position','Group','Party size','Queue order','Skip ahead','Decision'], rows: compare
  };
  return {plan, summary:(open-remaining)+' seats allocated · '+waiting+(waiting===1?' group waiting':' groups waiting'),
    note:remaining+' seats remain. Each offer keeps the full party together.',columns:['Queue position','Group','Party size','Decision'],rows};
}

export const app = { ...{
  "slug": "waitlist-seat",
  "title": "Waitlist Seats",
  "theme": "green",
  "action": "Allocate available seats",
  "description": "Allocate a fixed number of open seats to whole groups on a waitlist.",
  "fields": [
    {
      "id": "input",
      "label": "Waitlist groups",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One group and party size per line, in queue order."
    },
    {
      "id": "spots",
      "label": "Seats available",
      "kind": "number"
    },
    {
      "id": "mode",
      "label": "When a group does not fit",
      "initial": "next",
      "options": [
        [
          "next",
          "Consider the next group"
        ],
        [
          "stop",
          "Hold places for the queue"
        ]
      ]
    },
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Selected allocation'], ['detail', 'Compare both policies']] }
  ],
  "sample": {
    "input": "Green,3\nOrange,2\nBlue,1",
    "spots": "4",
    "mode": "next"
  }
}, solve };
