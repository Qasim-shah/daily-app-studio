import { columnIndex,csv,table } from './common.mjs';

const day=86_400_000;
function parseDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const date=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(date)&&new Date(date).toISOString().slice(0,10)===value?date:NaN;
}
export function solve({ source,asOf,target,stages,view }) {
  const date=parseDate(asOf);
  const defaultLimit=Number(target);
  if (!Number.isFinite(date) || !target.trim() || !Number.isInteger(defaultLimit) || defaultLimit<0 || defaultLimit>3650) {
    throw new Error('Enter a valid snapshot date and a whole default review threshold from 0 to 3,650 days.');
  }
  const limits=new Map();
  if (stages.trim()) {
    const rules=table(stages,'The stage limits CSV');
    const name=columnIndex(rules.columns,'Stage');
    const days=columnIndex(rules.columns,'Days');
    for (const [index,row] of rules.rows.entries()) {
      const stage=row[name].trim(),count=row[days].trim();
      if (!stage || limits.has(stage) || !/^\d+$/.test(count) || Number(count)>3650) {
        throw new Error('Check the stage and age limit on record '+(index+2)+'.');
      }
      limits.set(stage,Number(count));
    }
  }
  const data=table(source,'The work queue');
  const id=columnIndex(data.columns,'ID'), stage=columnIndex(data.columns,'Stage'), started=columnIndex(data.columns,'Started');
  const finished=data.columns.indexOf('Finished');
  const rows=[];
  const seen=new Set();
  let flagged=0;
  for (const [index,row] of data.rows.entries()) {
    const item=row[id].trim(), status=row[stage].trim(), start=row[started].trim(), end=row[finished]?.trim()??'';
    const entered=parseDate(start), exited=end?parseDate(end):Infinity;
    if (!item || seen.has(item) || !status || !Number.isFinite(entered) || Number.isNaN(exited) || exited<entered) {
      throw new Error('Check the unique ID, stage and dates on queue record '+(index+2)+'.');
    }
    seen.add(item);
    if (entered>date || exited<=date) continue;
    const elapsed=(date-entered)/day;
    const limit=limits.get(status)??defaultLimit;
    const over=elapsed>limit;
    if (over) flagged++;
    rows.push([item,status,start,elapsed,limit,over?'Past review threshold':'Within threshold']);
  }
  rows.sort((a,b)=>Number(b[5]==='Past review threshold')-Number(a[5]==='Past review threshold')||b[3]-a[3]||a[0].localeCompare(b[0]));
  const queue = rows.map(([item,stage,start,age,limit]) => {
    const days = limit + 1 - age;
    const review = date + days * day;
    const due = review < Date.UTC(10000,0,1) ? new Date(review).toISOString().slice(0,10) : 'Beyond year 9999';
    return [item,stage,due,days,days < 0 ? 'Overdue' : days === 0 ? 'Today' : 'Upcoming'];
  }).sort((a,b) => a[3]-b[3] || a[0].localeCompare(b[0]));
  const plan = {
    facts: [['Open',rows.length],['Review now',flagged],['Tomorrow',queue.filter(r=>r[3]===1).length]],
    advice: !queue.length ? 'No work is open on this date.' : flagged ? 'Review ' + queue[0][0] + ' first. It crossed the threshold on ' + queue[0][2] + '.' : 'Next up is ' + queue[0][0] + ' if it stays open.'
  };
  if (view === 'review') return {
    plan, summary:'Review order for ' + asOf,
    note:'Review starts the day after the threshold. Negative days indicate how long a review has been overdue.',
    columns:['ID','Stage','First review','Days until review','Priority'], rows:queue
  };
  const columns=['ID','Stage','Started','Calendar age (days)','Review threshold (days)','Finding'];
  return {
    plan, summary:rows.length+(rows.length===1?' open item · ':' open items · ')+flagged+' past the review threshold',
    note:'Open as of '+asOf+'. Age counts calendar days since work began. Each item uses the stage threshold when one is supplied.',
    columns,rows,artifact:{extension:'csv',body:csv([columns,...rows]),type:'text/csv;charset=utf-8'}
  };
}
export const app={
  slug:'wip-age-board',title:'WIP Age Board',theme:'earth',layout:'wide',action:'Review work item age',
  description:'See how long open work has spent in progress and flag items past a configurable age threshold.',
  fields:[
    {id:'source',label:'Work queue CSV',kind:'area',rows:8,file:'.csv',help:'Include ID, Stage, Started and optional Finished. Use YYYY-MM-DD dates.'},
    {id:'asOf',label:'Snapshot date',kind:'date'},
    {id:'target',label:'Default threshold (days)',kind:'number',initial:'7'},
    {id:'stages',label:'Stage thresholds CSV (optional)',kind:'area',rows:4,file:'.csv',help:'Include Stage and Days columns.'},
    {id:'view',label:'Queue view',initial:'age',options:[['age','Item age'],['review','Review dates by urgency']]}
  ],
  sample:{asOf:'2026-12-14',target:'7',stages:'Stage,Days\nReview,3',
    source:'ID,Stage,Started,Finished\nD-41,Review,2026-12-08,\nD-42,Build,2026-12-10,\nD-43,Build,2026-12-04,2026-12-12\nD-44,Review,2026-12-13,2026-12-16'},solve
};
