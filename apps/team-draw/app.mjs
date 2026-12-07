import {csvRows} from './common.mjs';
export function solve({input,size}) {
  const people=csvRows(input);
  const count=Number(size);
  if (people.length>160||!Number.isInteger(count)||count<2||count>20||count>people.length) throw new Error('Use up to 160 people and 2 to 20 groups, with at least one person per group.');
  const names=new Set();
  const roster=people.map(([raw,score,...extra])=>{
    const name=raw.trim(),rank=Number(score);
    if (!name||names.has(name)||extra.length||!Number.isInteger(rank)||rank<1||rank>10) throw new Error('Each roster row needs a unique name and rating from 1 to 10.');
    names.add(name);
    return {name,rank};
  }).sort((a,b)=>b.rank-a.rank);
  const groups=Array.from({length:count},(_,index)=>({index,total:0,people:[]}));
  for (const participant of roster) {
    const group=groups.slice().sort((a,b)=>a.people.length-b.people.length||a.total-b.total||a.index-b.index)[0];
    group.people.push(participant);group.total+=participant.rank;
  }
  const rows=groups.flatMap(group=>group.people.map(({name,rank})=>[group.index+1,name,rank]));
  const note='Group ratings · '+groups.map(group=>group.index+1+': '+(group.total/group.people.length).toFixed(1)+' average').join(' · ');
  return {summary:rows.length+' participants · '+count+' groups',note,columns:['Group','Participant','Rating'],rows};
}

export const app = { ...{
  "slug": "team-draw",
  "title": "Team Draw",
  "theme": "ink",
  "action": "Balance groups",
  "description": "Divide a roster into similarly sized groups using experience ratings as a balancing signal.",
  "fields": [
    {
      "id": "input",
      "label": "Roster",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One participant name and experience rating from 1 to 10 per line."
    },
    {
      "id": "size",
      "label": "Number of groups",
      "kind": "number",
      "initial": "2"
    }
  ],
  "sample": {
    "input": "Rae,9\nBo,8\nPaz,7\nNico,6\nMina,5\nIvy,4",
    "size": "2"
  }
}, solve };
