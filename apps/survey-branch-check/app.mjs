import { columnIndex,table } from './common.mjs';

function reach(start,edges) {
  const seen = new Set([start]);
  const queue = [start];
  for (let index=0;index<queue.length;index++) {
    for (const next of edges.get(queue[index]) ?? []) {
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return seen;
}

export function solve({ source,start }) {
  const data = table(source,'The branch CSV');
  const columns = ['Question','Answer','Next'].map(name=>columnIndex(data.columns,name));
  if (!data.rows.length || data.rows.length>1400) throw new Error('Enter 1 to 1,400 branch rules.');
  const graph = new Map(), reverse = new Map(), answerCounts = new Map();
  const records = data.rows.map((row,index)=>{
    const [question,answer,next] = columns.map(column=>row[column].trim());
    if (!question || !answer || !next || question==='END' || [question,answer,next].some(text=>text.length>120)) {
      throw new Error('Check Question, Answer, and Next on record ' + (index+2) + '. Reserve END for the finish.');
    }
    if (!graph.has(question)) graph.set(question,[]);
    graph.get(question).push(next);
    if (!reverse.has(next)) reverse.set(next,[]);
    reverse.get(next).push(question);
    const key = JSON.stringify([question,answer]);
    answerCounts.set(key,(answerCounts.get(key)??0)+1);
    return {question,answer,next,key};
  });
  const first = start.trim();
  if (!graph.has(first)) throw new Error('The starting question is missing from the branch list.');
  const reachable = reach(first,graph);
  const finish = reach('END',reverse);
  const check = new Map();
  let flagged = 0;
  const rows = records.map(({question,answer,next,key})=>{
    const issues = [];
    if (!reachable.has(question)) issues.push('Unreachable question');
    if (answerCounts.get(key)>1) issues.push('Duplicate answer rule');
    if (next!=='END' && !graph.has(next)) issues.push('Destination missing');
    else if (!finish.has(next)) issues.push('Cannot reach END');
    if (next!=='END' && graph.has(next)) {
      if (!check.has(next)) check.set(next,reach(next,graph));
      if (check.get(next).has(question)) issues.push('Can loop to this question');
    }
    if (issues.length) flagged++;
    return [question,answer,next,issues.join(' · ') || 'Branch reaches END'];
  });
  return {
    summary: records.length + (records.length===1?' branch · ':' branches · ') + flagged + ' to review',
    note:'Each row represents a possible answer and a destination. END is the terminal destination.',
    columns:['Question','Answer','Next','Finding'],
    rows
  };
}

export const app = {
  slug:'survey-branch-check',title:'Survey Branch Check',theme:'plum',layout:'wide',action:'Check survey paths',
  description:'Inspect a survey’s skip logic for unreachable questions, missing destinations, and loops.',
  fields:[
    {id:'start',label:'Starting question'},
    {id:'source',label:'Branch rules CSV',kind:'area',rows:8,file:'.csv',help:'Include Question, Answer, and Next. Use END for completion.'}
  ],
  sample:{start:'Q1',source:'Question,Answer,Next\nQ1,Yes,Q2\nQ1,No,END\nQ2,Next,Q3\nQ3,Repeat,Q2\nQX,Continue,Missing'},solve
};
