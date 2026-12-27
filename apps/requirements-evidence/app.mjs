import { columnIndex, table } from './common.mjs';

export function solve({ requirements, results, report = "summary" }) {
  const definitions=table(requirements,'The requirements CSV');
  const evidence=table(results,'The test results CSV');
  const id=columnIndex(definitions.columns,'Requirement');
  const title=columnIndex(definitions.columns,'Title');
  const fields=['Requirement','Test','Outcome'].map(name=>columnIndex(evidence.columns,name));
  if (!definitions.rows.length || definitions.rows.length>1000) throw new Error('Provide 1 to 1,000 requirements.');
  const items=new Map();
  for (const [index,row] of definitions.rows.entries()) {
    const key=row[id].trim(), name=row[title].trim();
    if (!key || !name || items.has(key)) throw new Error('Use a unique requirement and title on record '+(index+2)+'.');
    items.set(key,{name,tests:[]});
  }
  const actions = [];
  const next = {fail:'Fix and retest', blocked:'Resolve blocker', pending:'Run test'};
  const seen=new Set(), unlinked=[];
  for (const [index,row] of evidence.rows.entries()) {
    const [key,test,outcome]=fields.map(column=>row[column].trim());
    const status=outcome.toLowerCase();
    const pair=JSON.stringify([key,test]);
    if (!key || !test || seen.has(pair) || !['pass','fail','blocked','pending'].includes(status)) {
      throw new Error('Use a unique requirement and test pair with an accepted outcome on result record '+(index+2)+'.');
    }
    seen.add(pair);
    const item=items.get(key);
    if (!item || status !== 'pass') {
      actions.push([key, test, status, index + 2, item ? next[status] : 'Link to inventory']);
    }
    if (item) item.tests.push({test,status});
    else unlinked.push([key,'—',0,0,0,'Requirement missing from inventory',test]);
  }
  let passing=0;
  const rows=[];
  for (const [key,{name,tests}] of items) {
    const passed=tests.filter(item=>item.status==='pass').length;
    const failed=tests.filter(item=>item.status==='fail').length;
    const pending=tests.length-passed-failed;
    let finding='All linked tests passed';
    if (!tests.length) {
      finding='No linked test';
      actions.push([key, '—', 'missing', '—', 'Add a test']);
    }
    else if (failed) finding='Failing evidence';
    else if (pending) finding='Awaiting test results';
    else passing++;
    rows.push([key,name,passed,failed,pending,finding,tests.map(item=>item.test+' ('+item.status+')').join(' · ')]);
  }
  const plan = {
    facts: [['Passing', passing], ['Needs review', items.size - passing], ['Unlinked results', unlinked.length]],
    gauge: [passing + ' of ' + items.size + ' requirements verified by supplied tests', passing, items.size],
    advice: actions.length ? 'The action list separates failures, blockers, pending tests and missing links. Result record 1 is the header.'
      : 'Every listed requirement has passing evidence and all supplied results are linked.'
  };
  if (report === 'actions') return {
    summary: 'Open actions · ' + actions.length + ' · Requirement IDs · ' + new Set(actions.map(row => row[0])).size,
    plan, columns: ['Requirement','Test','Outcome','Result record','Next step'], rows: actions
  };
  return {
    plan,
    summary:passing+' of '+items.size+' requirements have passing evidence · '+unlinked.length+(unlinked.length===1?' unlinked result':' unlinked results'),
    note:'A requirement counts as passing when it has linked evidence and all listed tests passed.',
    columns:['Requirement','Title','Passed','Failed','Pending or blocked','Finding','Test IDs'],rows:[...rows,...unlinked]
  };
}
export const app={
  slug:'requirements-evidence',title:'Requirements Evidence',theme:'ink',layout:'wide',action:'Trace release evidence',
  description:'Link release requirements to test results and find requirements with failing, incomplete or missing evidence.',
  fields:[
    {id:'requirements',label:'Requirements CSV',kind:'area',rows:7,file:'.csv',help:'Use Requirement and Title columns.'},
    {id:'results',label:'Test results CSV',kind:'area',rows:7,file:'.csv',help:'Use Requirement, Test and Outcome. Outcomes are pass, fail, blocked, or pending.'},
    {id:'report',label:'Report',initial:'summary',options:[['summary','Requirement summary'],['actions','Open actions']]}
  ],
  sample:{requirements:'Requirement,Title\nR1,Open a saved draft\nR2,Send a preview\nR3,Remove a draft',
    results:'Requirement,Test,Outcome\nR1,T12,pass\nR2,T15,pass\nR2,T16,fail\nR4,T20,pending'},solve
};
