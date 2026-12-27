import { columnIndex,table } from './common.mjs';
const format=value=>Number.isFinite(value)?(value*100).toFixed(2)+'%':'—';

export function solve({ source, view = 'rates' }) {
  const data=table(source,'The counts CSV');
  const fields=['Group','Events','Opportunities'].map(name=>columnIndex(data.columns,name));
  if (!data.rows.length) throw new Error('Enter at least one row of event counts.');
  const buckets=new Map();
  const all={events:0,denom:0,rates:0,measured:0,empty:0};
  for (const [index,row] of data.rows.entries()) {
    const [group,events,opportunities]=fields.map(column=>row[column].trim());
    if (!group || !/^\d{1,12}$/.test(events) || !/^\d{1,12}$/.test(opportunities) || +events>+opportunities) {
      throw new Error('Check the group and counts on record '+(index+2)+'. Events cannot exceed opportunities.');
    }
    if (!buckets.has(group)) buckets.set(group,{events:0,denom:0,rates:0,measured:0,empty:0});
    for (const item of [all,buckets.get(group)]) {
      item.events+=Number(events);
      item.denom+=Number(opportunities);
      if (+opportunities) {
        item.measured++;
        item.rates+=Number(events)/Number(opportunities);
      } else item.empty++;
    }
  }
  function line(group,record) {
    return [group,record.events,record.denom,format(record.events/record.denom),
      format(record.rates/record.measured),record.empty];
  }
  const overall = all.events / all.denom;
  const impact = [];
  let largest = 0;
  for (const [group, record] of buckets) {
    const rest = all.denom - record.denom;
    const without = rest ? (all.events - record.events) / rest : NaN;
    const change = (without - overall) * 100;
    if (Number.isFinite(change)) largest = Math.max(largest, Math.abs(change));
    impact.push([group, format(record.denom / all.denom), format(record.events / record.denom),
      format(without), rest ? Number(change.toFixed(4)) : '—', !rest ? 'No remaining opportunities'
        : !record.denom ? 'No weight' : 'Compared']);
  }
  return {
    plan: {
      facts: [['Opportunities', all.denom], ['Rows without opportunities', all.empty], ['Largest shift (pp)', buckets.size > 1 && all.denom ? Number(largest.toFixed(4)) : '—']],
      advice: !all.denom ? 'There are no opportunities to calculate a rate. Add counts for at least one group.'
        : 'The omission report removes one group at a time. Positive shifts mean the remaining rate is higher. Shifts use percentage points (pp).'
    },
    summary:format(all.events/all.denom)+' overall rate · '+buckets.size+(buckets.size===1?' group':' groups'),
    note:'The weighted rate divides total events by total opportunities. Mean row rate weights each row with opportunities equally.',
    columns: view === 'impact' ? ['Omitted group','Weight','Group rate','Remaining rate','Shift (pp)','Status'] : ['Group','Events','Opportunities','Weighted rate','Mean row rate','Zero-opportunity rows'],
    rows:view === 'impact' ? impact : [line('Overall',all),...[...buckets].map(([group,record])=>line(group,record))]
  };
}
export const app={
  slug:'rate-rollup',title:'Rate Rollup',theme:'blue',layout:'wide',action:'Calculate pooled rates',
  description:'Combine rates from groups with different sample sizes and compare the pooled result with the mean of individual rows.',
  fields:[{id:'source',label:'Event counts CSV',kind:'area',rows:8,file:'.csv',help:'Use Group, Events, and Opportunities columns with whole counts.'},
    {id:'view',label:'Report',initial:'rates',options:[['rates','Pooled rates'],['impact','Omit one group']]}],
  sample:{source:'Group,Events,Opportunities\nNorth,8,10\nNorth,50,100\nSouth,7,10\nSouth,45,90\nSouth,0,0'},solve
};
