import {csvRows} from './common.mjs';
export function solve({input, bounds = 'closed', report = 'cases'}) {
  const fields=csvRows(input);
  if (fields.length>300) throw new Error('Use up to 300 fields.');
  const seen=new Set();
  const lowOpen = bounds === 'open' || bounds === 'left';
  const highOpen = bounds === 'open' || bounds === 'right';
  const ranges = [];
  const rows=fields.flatMap(([raw,l,h,...extra])=>{
    const field=raw.trim(),start=Number(l),end=Number(h);
    if (!field||seen.has(field)||extra.length||![l,h].every(value=>/^-?\d{1,12}$/.test(value?.trim()))||start>end) {
      throw new Error('Use unique field names and ordered integer bounds.');
    }
    seen.add(field);
    const first = start + Number(lowOpen), last = end - Number(highOpen);
    const count = Math.max(0, last - first + 1);
    ranges.push([field, count ? first : '—', count ? last : '—', count, count ? 'Testable' : 'No accepted integer']);
    const values=[...new Set([start-1,start,start+1,end-1,end,end+1])].sort((a,b)=>a-b);
    return values.map(value=>[field,value,value<start?'Reject: below minimum':value>end?'Reject: above maximum':
      value < first || value > last ? 'Reject: excluded endpoint' : 'Accept']);
  });
  const empty = ranges.filter(row => !row[3]).length;
  const accepted = rows.filter(row => row[2] === 'Accept').length;
  const plan = {
    facts: [['Accept cases', accepted], ['Reject cases', rows.length - accepted], ['Empty ranges', empty]],
    advice: empty ? 'Some ranges contain no valid integer. Check the endpoint setting and bounds before using these cases.'
      : 'The range report gives the first and last allowed integers. The case list tests only boundary values and neighbors.'
  };
  if (report === 'ranges') return {
    plan, summary: ranges.length + ' ranges · ' + empty + ' empty',
    columns: ['Field','First allowed','Last allowed','Integer count','Status'], rows: ranges
  };
  return {plan, summary:rows.length+' test cases · '+fields.length+' fields',
    note:'Cases cover each stated boundary and its neighbors, with duplicates removed for narrow ranges.',
    columns:['Field','Test input','Expected result'],rows};
}

export const app = { ...{
  "slug": "boundary-cases",
  "title": "Boundary Cases",
  "theme": "ink",
  "action": "Generate test rows",
  "description": "Generate integer test cases just inside, on, and just outside inclusive or exclusive field limits.",
  "fields": [
    {
      "id": "input",
      "label": "Field bounds",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One field name and its lower and upper integer limits per line."
    },
    {id:'bounds',label:'Endpoints',wide:true,initial:'closed',options:[['closed','Include both'],['left','Exclude lower'],['right','Exclude upper'],['open','Exclude both']]},
    {id:'report',label:'Report',wide:true,initial:'cases',options:[['cases','Test cases'],['ranges','Integer ranges']]}
  ],
  "sample": {
    "input": "Items,1,5\nSeats,3,3"
  }
}, solve };
