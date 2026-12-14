import { columnIndex,table } from './common.mjs';

export function solve({ parameters,cases,show }) {
  const plan = table(parameters,'The parameter CSV');
  const tests = table(cases,'The executed-case CSV');
  const param = columnIndex(plan.columns,'Parameter');
  const level = columnIndex(plan.columns,'Value');
  const values = new Map();
  for (const [index,row] of plan.rows.entries()) {
    const name = row[param].trim(), value = row[level].trim();
    if (!name || !value) throw new Error('Enter a parameter and value on record ' + (index+2) + '.');
    if (!values.has(name)) values.set(name,new Set());
    if (values.get(name).has(value)) throw new Error('Duplicate value for parameter ' + name + '.');
    values.get(name).add(value);
  }
  if (values.size<2 || values.size>10 || [...values.values()].some(levels=>levels.size>16)) {
    throw new Error('Use 2 to 10 parameters with up to 16 values each.');
  }
  const factors = [...values.keys()];
  const columns = factors.map(name=>columnIndex(tests.columns,name));
  const pairs=[];
  for (let i=0;i<factors.length;i++) for (let j=i+1;j<factors.length;j++) pairs.push([i,j]);
  const observed = pairs.map(()=>new Map());
  for (const [entry,row] of tests.rows.entries()) {
    const chosen=columns.map(column=>row[column].trim());
    for (const [index,name] of factors.entries()) {
      if (!values.get(name).has(chosen[index])) throw new Error('Unknown value for ' + name + ' in case record ' + (entry+2) + '.');
    }
    for (const [index,[a,b]] of pairs.entries()) {
      const pair=JSON.stringify([chosen[a],chosen[b]]);
      observed[index].set(pair,(observed[index].get(pair)??0)+1);
    }
  }
  let covered=0,total=0;
  const rows=[];
  for (const [index,[a,b]] of pairs.entries()) {
    const first=factors[a],second=factors[b];
    for (const x of values.get(first)) for (const y of values.get(second)) {
      const seen=observed[index].get(JSON.stringify([x,y]))??0;
      total++;
      if (seen) covered++;
      if (!seen || show==='all') rows.push([first,x,second,y,seen,seen?'Covered':'Missing']);
    }
  }
  return {
    summary: covered+' of '+total+' value pairs covered · '+(covered/total*100).toFixed(1)+'%',
    note:'Pairs are drawn from the declared values. Each row in the executed-case CSV adds evidence for the pairs it contains.',
    columns:['First parameter','First value','Second parameter','Second value','Executed cases','Finding'],
    rows
  };
}

export const app={
  slug:'pair-coverage',title:'Pair Coverage',theme:'blue',layout:'wide',action:'Find untested pairs',
  description:'Compare an executed test matrix against the declared parameter values and list pairs still untested.',
  fields:[
    {id:'parameters',label:'Parameter values CSV',kind:'area',rows:7,file:'.csv',help:'Use Parameter and Value columns, one row for each allowed value.'},
    {id:'cases',label:'Executed cases CSV',kind:'area',rows:7,file:'.csv',help:'Use a column for every parameter and one row for each executed case.'},
    {id:'show',label:'Rows to show',initial:'missing',options:[['missing','Missing pairs'],['all','All pairs']]}
  ],
  sample:{parameters:'Parameter,Value\nBrowser,Chrome\nBrowser,Safari\nWidth,Mobile\nWidth,Desktop\nMode,Light\nMode,Dark',
    cases:'Browser,Width,Mode\nChrome,Mobile,Light\nChrome,Desktop,Dark\nSafari,Mobile,Dark',show:'missing'},solve
};
