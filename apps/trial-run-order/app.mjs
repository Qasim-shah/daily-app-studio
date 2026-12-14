import { columnIndex, table } from './common.mjs';

function randomFor(seed) {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.codePointAt(0),16777619) >>> 0;
  return () => {
    state = (Math.imul(state,1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function solve({ source, repeats, seed, ordering }) {
  const data = table(source,'The factor CSV');
  const factorColumn = columnIndex(data.columns,'Factor');
  const levelColumn = columnIndex(data.columns,'Level');
  const rep = Number(repeats);
  if (!Number.isInteger(rep) || rep < 1 || rep > 20 || !seed.trim() || seed.length > 120 ||
      !data.rows.length || data.rows.length > 100) {
    throw new Error('Enter 1 to 100 factor levels, 1 to 20 repeats, and a short shuffle seed.');
  }
  const factors = new Map();
  const reserved = new Set(['Run','Replicate','Standard setting','Response','Notes']);
  for (const [index,row] of data.rows.entries()) {
    const name = row[factorColumn].trim();
    const level = row[levelColumn].trim();
    if (!name || !level || reserved.has(name)) throw new Error('Enter a factor with a non-reserved name and a level on record ' + (index + 2) + '.');
    if (!factors.has(name)) factors.set(name,new Set());
    if (factors.get(name).has(level)) throw new Error('Duplicate level for factor ' + name + '.');
    factors.get(name).add(level);
  }
  const combinations = [...factors.values()].reduce((product,levels) => product * levels.size,1);
  if (factors.size > 8 || combinations * rep > 1000 || [...factors.values()].some(levels=>levels.size < 2)) {
    throw new Error('Choose up to eight factors, at least two levels per factor, and up to 1,000 total runs.');
  }
  const settings = [...factors.values()].reduce(
    (rows,levels) => rows.flatMap(row => [...levels].map(level=>[...row,level])),
    [[]]
  );
  const mix = randomFor(seed.trim());
  const blocks = Array.from({length:rep},(_,index) => settings.map((setting,standard) => [index+1,standard+1,...setting]));
  const batches = ordering === 'all' ? [blocks.flat()] : blocks;
  for (const batch of batches) {
    for (let i = batch.length - 1; i > 0; i--) {
      const j = Math.floor(mix() * (i + 1));
      [batch[i],batch[j]] = [batch[j],batch[i]];
    }
  }
  const rows = batches.flat().map((row,index)=>[index+1,...row,'','']);
  return {
    summary: rows.length + ' runs · ' + combinations + ' settings · ' + rep + (rep === 1 ? ' replicate' : ' replicates'),
    note:'Use the same factors, options, and seed to reproduce the order. The CSV includes blank response and notes fields.',
    columns:['Run','Replicate','Standard setting',...factors.keys(),'Response','Notes'],
    rows
  };
}

export const app = {
  slug:'trial-run-order',title:'Trial Run Order',theme:'green',layout:'wide',action:'Randomize trial runs',
  description:'Plan a small full-factorial experiment with repeatable randomization and a worksheet for recording results.',
  fields:[
    {id:'source',label:'Factor levels CSV',kind:'area',rows:7,file:'.csv',help:'Use Factor and Level columns. Include at least two levels for each factor.'},
    {id:'repeats',label:'Replicates',kind:'number',initial:'2'},
    {id:'seed',label:'Shuffle seed',help:'Save this text to reproduce the same order.'},
    {id:'ordering',label:'Randomization',initial:'blocks',options:[['blocks','Shuffle within each replicate'],['all','Shuffle every run together']]}
  ],
  sample:{source:'Factor,Level\nPaper,Matte\nPaper,Gloss\nInk setting,Standard\nInk setting,Dense',repeats:'2',seed:'print-trial-1',
    ordering:'blocks'},
  solve
};
