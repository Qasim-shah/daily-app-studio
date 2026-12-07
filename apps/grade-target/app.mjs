import {csvRows} from './common.mjs';
function percent(value,label) {
  const text=value?.trim()||'';
  if (!/^\d{1,3}(?:\.\d{1,4})?$/.test(text)||Number(text)>100) throw new Error(label+' must be between 0 and 100.');
  return Number(text);
}
export function solve({input,target}) {
  const goal=percent(target,'The target');
  let filled=0,developed=0;
  const seen=new Set();
  for (const [label,w,p,...extra] of csvRows(input)) {
    const name=label.trim();
    if (!name||seen.has(name)||extra.length) throw new Error('Use each category name once.');
    seen.add(name);
    const weight=percent(w,'Weight'),grade=percent(p,'Grade');
    filled+=weight;developed+=weight*grade/100;
  }
  if (filled<=0||filled>=100) throw new Error('The completed category weights must leave some weight remaining.');
  const left=100-filled;
  const needed=Math.max(0,(goal-developed)/left*100);
  const show=value=>value.toFixed(2)+'%';
  const rows=[['Target',show(goal),show(needed),needed>100?'Above 100%':'Possible'],
    ...[60,75,90,100].map(score=>['Scenario',show(developed+left*score/100),show(score),''])];
  return {summary:show(needed)+' needed across the remaining '+Number(left.toFixed(4))+'%',
    note:'This uses the stated category weights and does not apply any additional course grading rules.',
    columns:['Case','Overall grade','Average on remaining work','Status'],rows};
}

export const app = { ...{
  "slug": "grade-target",
  "title": "Grade Target",
  "theme": "plum",
  "action": "Calculate grade scenarios",
  "description": "See what average is needed on remaining coursework using your grading weights and target.",
  "fields": [
    {
      "id": "input",
      "label": "Completed categories",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One name, weight percent, and earned percent per line."
    },
    {
      "id": "target",
      "label": "Overall grade target",
      "kind": "number",
      "initial": "85"
    }
  ],
  "sample": {
    "input": "Labs,30,90\nAssignments,40,80",
    "target": "85"
  }
}, solve };
