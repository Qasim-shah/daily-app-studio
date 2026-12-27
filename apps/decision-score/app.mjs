import {table,csvRows,columnIndex} from './common.mjs';
export function solve({input,weights,report}) {
  const data=table(input,'Option ratings');
  const label=columnIndex(data.columns,'Option');
  const used=new Set();
  const criteria=csvRows(weights).map(([title,strength,...extra])=>{
    const name=title.trim(),weight=Number(strength);
    if (name==='Option'||used.has(name)||extra.length||!Number.isFinite(weight)||weight<=0||weight>1000) throw new Error('Each criterion needs a unique rating column and a positive weight up to 1,000.');
    used.add(name);
    return {name,weight,index:columnIndex(data.columns,name)};
  });
  if (!data.rows.length||data.rows.length>250) throw new Error('Use 1 to 250 options.');
  const total=criteria.reduce((sum,c)=>sum+c.weight,0);
  const options=new Set();
  const sorted=data.rows.map(row=>{
    const option=row[label].trim();
    if (!option||options.has(option)) throw new Error('Enter unique option names.');
    options.add(option);
    const contributions=criteria.map(({index,weight,name})=>{
      const raw=row[index].trim(),score=Number(raw);
      if (!raw||!Number.isFinite(score)||score<0||score>10) throw new Error(option+' needs a rating from 0 to 10 for '+name+'.');
      return score * 10 * weight / total;
    });
    return {option,ratings:criteria.map(c => Number(row[c.index])),contributions,score:contributions.reduce((sum,c)=>sum+c,0)};
  }).sort((a,b)=>b.score-a.score);
  const leaders = list => list.filter(x => Math.abs(x.score - list[0].score) < 1e-10).map(x => x.option);
  const baseline = leaders(sorted);
  const plan = {
    facts: [['Options', sorted.length], ['Criteria', criteria.length], ['Top score', sorted[0].score.toFixed(2)]],
    advice: (baseline.length > 1 ? 'Tied for first · ' : 'Highest score · ') + baseline.join(', ')
  };
  if (report === 'detail') {
    if (criteria.length < 2) throw new Error('Include at least two criteria to test the effect of removing one.');
    let changes = 0;
    const rows = criteria.map((criterion, omitted) => {
      const kept = criteria.filter((_, i) => i !== omitted);
      const denominator = kept.reduce((sum,c) => sum + c.weight, 0);
      const ranking = sorted.map(({option, ratings}) => {
        const score = criteria.reduce((sum, c, i) => i === omitted ? sum : sum + ratings[i] * 10 * (c.weight / denominator), 0);
        return {option, score};
      }).sort((a, b) => b.score - a.score);
      const top = leaders(ranking);
      const changed = top.length !== baseline.length || top.some(name => !baseline.includes(name));
      if (changed) changes++;
      return [criterion.name, top.join(', '), ranking[0].score.toFixed(2), changed ? 'Changed' : 'Same leaders'];
    });
    return {
      plan, summary: 'Leader changes in ' + changes + ' of ' + criteria.length + ' scenarios',
      note: 'Each scenario removes one criterion and rescales the remaining weights to 100. Ties use unrounded scores.',
      columns: ['Removed criterion','Leaders','Top score','Compared with original'], rows
    };
  }
  return {plan, summary:sorted.length+' options scored',note:'Total is out of 100. Criterion columns show their contribution to that total.',
    columns:['Option','Weighted score',...criteria.map(c=>c.name)],rows:sorted.map(({option,score,contributions})=>[option,score.toFixed(2),...contributions.map(c=>c.toFixed(2))])};
}

export const app = { ...{
  "slug": "decision-score",
  "title": "Decision Score",
  "theme": "plum",
  "action": "Rank options",
  "description": "Compare options against a shared set of weighted criteria and see how each score contributes.",
  "fields": [
    {
      "id": "input",
      "label": "Option ratings",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "CSV with Option followed by criterion columns. Rate each from 0 to 10."
    },
    {
      "id": "weights",
      "label": "Criterion weights",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One criterion and positive weight per line."
    },
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Weighted scores'], ['detail', 'Remove one criterion']] }
  ],
  "sample": {
    "input": "Option,Support,Features\nJuniper,7,9\nMaple,9,6\nCedar,8,8",
    "weights": "Support,2\nFeatures,1"
  },
  "layout": "wide"
}, solve };
