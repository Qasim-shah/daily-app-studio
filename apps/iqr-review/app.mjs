import { columnIndex, csv, table } from './common.mjs';

function percentile(sorted,fraction) {
  const index=(sorted.length-1)*fraction;
  const left=Math.floor(index);
  return sorted[left]+(sorted[Math.ceil(index)]-sorted[left])*(index-left);
}
const display=value=>Number(value.toPrecision(10));

export function solve({ source, multiplier, show }) {
  const factor=Number(multiplier);
  if (!multiplier.trim() || !Number.isFinite(factor) || factor<0.5 || factor>10) throw new Error('Use a fence multiplier from 0.5 to 10.');
  const data=table(source,'The sample CSV');
  const fields=['ID','Value'].map(name=>columnIndex(data.columns,name));
  const groupColumn=data.columns.indexOf('Group');
  if (!data.rows.length) throw new Error('Enter at least one sample.');
  const groups=new Map(), seen=new Set();
  for (const [index,row] of data.rows.entries()) {
    const [id,raw]=fields.map(column=>row[column].trim());
    const group=groupColumn===-1?'All':row[groupColumn].trim();
    const value=Number(raw), key=JSON.stringify([group,id]);
    if (!group || !id || !raw || seen.has(key) || !Number.isFinite(value) || Math.abs(value)>1e15) {
      throw new Error('Check the group, unique sample ID and numeric value on record '+(index+2)+'.');
    }
    seen.add(key);
    if (!groups.has(group)) groups.set(group,[]);
    groups.get(group).push({id,value});
  }
  const rows=[];
  let findings=0, small=0, checked=0, flat=0;
  for (const [group,values] of groups) {
    if (values.length<4) {
      small++;
      if (show === 'groups') rows.push([group, values.length, '—', '—', '—', '—', '—', '—', 'Too few samples']);
      else if (show === 'all') {
        for (const {id, value} of values) rows.push([group, id, value, '—', '—', 'Too few samples']);
      } else rows.push([group,'—',values.length,'—','—','Group has fewer than four samples']);
      continue;
    }
    const sorted=values.map(item=>item.value).sort((a,b)=>a-b);
    const q1=percentile(sorted,.25),q3=percentile(sorted,.75);
    const band=(q3-q1)*factor;
    const low=q1-band,high=q3+band;
    checked += values.length;
    if (q3 === q1) flat++;
    let below = 0, above = 0;
    for (const {id,value} of values) {
      if (value < low) below++;
      if (value > high) above++;
      const issue=value<low?'Below lower fence':value>high?'Above upper fence':'Within fences';
      if (issue!=='Within fences') findings++;
      if (show==='all'||(show!=='groups' && issue!=='Within fences')) rows.push([group,id,value,display(low),display(high),issue]);
    }
    if (show === 'groups') {
      rows.push([group, values.length, display(q1), display(percentile(sorted, .5)), display(q3),
        display(q3 - q1), below, above, q3 === q1 ? 'Zero IQR' : 'Checked']);
    }
  }
  const columns=show==='groups' ? ['Group','Samples','Q1','Median','Q3','IQR','Below','Above','Status'] : ['Group','Sample','Value or count','Lower fence','Upper fence','Finding'];
  return {
    summary:findings+(findings===1?' value':' values')+' outside fences · '+small+(small===1?' small group':' small groups'),
    plan: {
      facts: [['Checked samples', checked], ['Unchecked samples', data.rows.length - checked], ['Zero IQR groups', flat]],
      gauge: checked ? [findings + ' of ' + checked + ' checked values outside fences', findings, checked] : null,
      advice: !checked ? 'Each group needs at least four samples. No fences could be calculated.'
        : flat ? 'When Q1 and Q3 coincide, any different value falls outside the fences. Review the group before excluding data.'
        : 'Compare the group medians and spreads. A finding calls for review before removing any value.'
    },
    note:'Quartiles use linear interpolation in each group. Samples outside either fence are listed for review.',
    columns,rows,artifact:{extension:'csv',body:csv([columns,...rows]),type:'text/csv;charset=utf-8'}
  };
}
export const app={
  slug:'iqr-review',title:'IQR Review',theme:'blue',layout:'wide',action:'Find values outside fences',
  description:'Review values outside interquartile-range fences within each group of measurements.',
  fields:[
    {id:'source',label:'Sample measurements CSV',kind:'area',rows:8,file:'.csv',help:'Use ID, Value and optional Group columns.'},
    {id:'multiplier',label:'IQR fence multiplier',initial:'1.5'},
    {id:'show',label:'Rows to show',initial:'review',options:[['review','Findings'],['all','All measurements'],['groups','Group statistics']]}
  ],
  sample:{source:'Group,ID,Value\nNorth,N1,10\nNorth,N2,11\nNorth,N3,12\nNorth,N4,13\nNorth,N5,50\nSouth,S1,9\nSouth,S2,11',multiplier:'1.5',show:'review'},solve
};
