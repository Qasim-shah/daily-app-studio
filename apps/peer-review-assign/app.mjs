import { columnIndex,table } from './common.mjs';

export function assign(people,required,limit,excludeGroup) {
  const size = people.length;
  const source = 2 * size, sink = source + 1;
  const edges = Array.from({length:sink+1},()=>[]);
  function connect(from,to,capacity) {
    const edge = {to,cap:capacity,reverse:edges[to].length};
    edges[to].push({to:from,cap:0,reverse:edges[from].length});
    edges[from].push(edge);
    return edge;
  }
  const eligible = [];
  for (let reviewer = 0; reviewer < size; reviewer++) {
    connect(source,reviewer,limit);
    connect(size+reviewer,sink,required);
    for (let offset = 1; offset < size; offset++) {
      const author = (reviewer + offset) % size;
      if (excludeGroup && people[reviewer].group && people[reviewer].group===people[author].group) continue;
      const edge = connect(reviewer,size+author,1);
      eligible.push({reviewer,author,edge});
    }
  }
  while (true) {
    const previous = Array(edges.length).fill(null);
    previous[source] = [];
    const queue = [source];
    for (let i=0;i<queue.length && !previous[sink];i++) {
      const from = queue[i];
      for (const edge of edges[from]) {
        if (!edge.cap || previous[edge.to]) continue;
        previous[edge.to] = [from,edge];
        queue.push(edge.to);
      }
    }
    if (!previous[sink]) break;
    for (let at=sink;at!==source;) {
      const [from,edge] = previous[at];
      edge.cap--;
      edges[at][edge.reverse].cap++;
      at = from;
    }
  }
  return eligible.filter(({edge})=>edge.cap===0).map(({reviewer,author})=>[reviewer,author]);
}

export function solve({ roster,perSubmission,maxReviews,groups }) {
  const data = table(roster,'The workshop CSV');
  const personColumn = columnIndex(data.columns,'Person');
  const groupColumn = data.columns.indexOf('Group');
  const required = Number(perSubmission), limit = Number(maxReviews);
  if (!Number.isInteger(required) || required<1 || required>8 ||
      !Number.isInteger(limit) || limit<1 || limit>8 ||
      data.rows.length<2 || data.rows.length>80) {
    throw new Error('Enter 2 to 80 people and review quantities from 1 to 8.');
  }
  const seen = new Set();
  const people = data.rows.map((row,index)=>{
    const name = row[personColumn].trim(), group = row[groupColumn]?.trim() ?? '';
    if (!name || seen.has(name)) throw new Error('Use a unique person identifier on record ' + (index+2) + '.');
    seen.add(name);
    return {name,group};
  });
  const assignments = assign(people,required,limit,groups==='outside');
  const received = Array(people.length).fill(0);
  const effort = Array(people.length).fill(0);
  for (const [reviewer,author] of assignments) {
    received[author]++;
    effort[reviewer]++;
  }
  const rows = assignments.map(([reviewer,author])=>
    [people[author].name,people[reviewer].name,effort[reviewer],'Assigned']);
  for (let index = 0;index<people.length;index++) {
    if (received[index] < required) rows.push([people[index].name,'—','—',(required-received[index]) + ' review slots open']);
  }
  return {
    summary: assignments.length + ' of ' + (people.length*required) + ' review slots filled',
    note:'Each person represents one submission. The assignment maximizes filled slots subject to reviewer limits and the group rule.',
    columns:['Submission owner','Reviewer','Reviewer total','Status'],
    rows
  };
}

export const app = {
  slug:'peer-review-assign',title:'Peer Review Assign',theme:'blue',layout:'wide',action:'Assign peer reviews',
  description:'Allocate workshop submissions to reviewers while respecting workload limits and optional group exclusions.',
  fields:[
    {id:'roster',label:'Workshop roster CSV',kind:'area',rows:7,file:'.csv',help:'Use Person and optional Group columns. Give each person one row.'},
    {id:'perSubmission',label:'Reviews per submission',kind:'number',initial:'2'},
    {id:'maxReviews',label:'Maximum reviews per person',kind:'number',initial:'2'},
    {id:'groups',label:'Group rule',initial:'outside',options:[['outside','Exclude reviews within a named group'],['any','Allow reviews across any group']]}
  ],
  sample:{roster:'Person,Group\nAvery,North\nJo,North\nSam,South\nMina,South\nLee,West\nNoah,West',
    perSubmission:'2',maxReviews:'2',groups:'outside'},solve
};
