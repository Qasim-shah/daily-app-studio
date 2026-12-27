import { columnIndex, table } from './common.mjs';

function timestamp(text) {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(text)) return NaN;
  const value=Date.parse(text);
  const day=Date.parse(text.slice(0,10)+'T00:00:00Z');
  return Number.isFinite(day)&&new Date(day).toISOString().slice(0,10)===text.slice(0,10)?value:NaN;
}

export function solve({ source, through, terminal, report }) {
  const end=timestamp(through.trim());
  if (!Number.isFinite(end)) throw new Error('Enter an end timestamp with an explicit offset.');
  const skip=new Set(terminal.split(',').map(text=>text.trim()).filter(Boolean));
  const data=table(source,'The transition CSV');
  const columns=['Item','Stage','At'].map(name=>columnIndex(data.columns,name));
  if (!data.rows.length) throw new Error('Provide at least one transition.');
  const timelines=new Map();
  for (const [index,row] of data.rows.entries()) {
    const [id,stage,text]=columns.map(column=>row[column].trim());
    const at=timestamp(text);
    if (!id || !stage || !Number.isFinite(at)) throw new Error('Check the item, stage and offset timestamp on record '+(index+2)+'.');
    if (at>end) continue;
    if (!timelines.has(id)) timelines.set(id,[]);
    timelines.get(id).push({stage,at});
  }
  if (!timelines.size) throw new Error('No transitions are at or before the report end.');
  const rows=[];
  let visits=0, returns=0;
  const detail = [];
  for (const [id,events] of timelines) {
    events.sort((a,b)=>a.at-b.at);
    const changes=[];
    for (const [i, event] of events.entries()) {
      // Check the raw sequence before collapsing consecutive repeats.
      if (i && events[i-1].at === event.at && events[i-1].stage !== event.stage) {
        throw new Error('Item '+id+' has two stages at the same time.');
      }
      const prior=changes.at(-1);
      if (prior?.stage===event.stage) continue;
      changes.push(event);
    }
    const sums=new Map();
    for (const [index,event] of changes.entries()) {
      if (skip.has(event.stage)) continue;
      const until=changes[index+1]?.at??end;
      const record=sums.get(event.stage)??{duration:0,visits:0};
      record.duration+=until-event.at;
      record.visits++;
      visits++;
      if (record.visits > 1) returns++;
      detail.push([id, event.stage, record.visits, new Date(event.at).toISOString(), new Date(until).toISOString(),
        Number(((until - event.at) / 3600000).toFixed(3)), changes[index+1] ? 'Ended' : 'At report end']);
      sums.set(event.stage,record);
    }
    for (const [stage,record] of sums) rows.push([id,stage,record.visits,Number((record.duration/3600000).toFixed(3))]);
  }
  if (!rows.length) throw new Error('All stages are excluded from the report.');
  const plan = {
    facts: [['Items', timelines.size], ['Included visits', visits], ['Return visits', returns]],
    advice: 'The visit log separates time spent on returns. Excluded stages end the preceding visit but do not add hours.'
  };
  if (report === 'detail') return {
    plan, summary: visits + (visits === 1 ? ' visit · ' : ' visits · ') + returns + (returns === 1 ? ' return' : ' returns'),
    note: 'Times are UTC. Visits are numbered per item and stage. Hours are rounded separately for each visit.',
    columns: ['Item','Stage','Visit','Start (UTC)','End (UTC)','Hours','Status'], rows: detail
  };
  return {
    plan,
    summary:timelines.size+(timelines.size===1?' item · ':' items · ')+visits+(visits===1?' stage visit':' stage visits'),
    note:'Hours are elapsed time. A final included stage runs through the report end, and repeated visits are added together.',
    columns:['Item','Stage','Visits','Elapsed hours'],rows
  };
}
export const app={
  slug:'stage-time-ledger',title:'Stage Time Ledger',theme:'ink',layout:'wide',action:'Total time by stage',
  description:'Turn a transition history into cumulative time spent in each stage, including return visits.',
  fields:[
    {id:'source',label:'Stage history CSV',kind:'area',rows:8,file:'.csv',help:'Use Item, Stage and At columns. Include time offsets on all timestamps.'},
    {id:'through',label:'Report end timestamp'},
    {id:'terminal',label:'Excluded stages (optional)',help:'Separate stage names with commas.'},
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Stage totals'], ['detail', 'Visit log']] }
  ],
  sample:{source:'Item,Stage,At\nA1,Review,2026-12-21T09:00:00Z\nA1,Changes,2026-12-21T10:00:00Z\nA1,Review,2026-12-21T11:30:00Z\nA1,Done,2026-12-21T13:00:00Z',through:'2026-12-21T17:00:00Z',terminal:'Done'},
  solve
};
