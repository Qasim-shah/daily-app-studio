import {csvRows} from './common.mjs';
function percent(value,label) {
  const text=value?.trim()||'';
  if (!/^\d{1,3}(?:\.\d{1,4})?$/.test(text)||Number(text)>100) throw new Error(label+' must be between 0 and 100.');
  return Number(text);
}
// Work in ten-thousandths of a percent. Products stay below 10^12.
const units = (value, label) => Math.round(percent(value, label) * 10000);
const full = 1000000;
const show = value => (value / 1e10).toFixed(2) + '%';

export function solve({ input, target, planned = '' }) {
  const goal = units(target, 'The target') * full;
  const forecast = planned.trim() ? units(planned, 'Your planned average') : null;
  let filled = 0, earned = 0;
  const seen = new Set();
  for (const [label, w, p, ...extra] of csvRows(input)) {
    const name = label.trim();
    if (!name || seen.has(name) || extra.length) throw new Error('Use each category name once.');
    seen.add(name);
    const weight = units(w, 'Weight');
    filled += weight;
    earned += weight * units(p, 'Grade');
  }
  if (filled <= 0 || filled >= full) throw new Error('The completed category weights must leave some weight remaining.');
  const left = full - filled;
  const best = earned + left * full;
  const secured = earned >= goal;
  const reachable = best >= goal;
  const needed = Math.ceil(Math.max(0, goal - earned) / (left * 100)) * 100;
  const required = (needed / 10000).toFixed(2) + '%';
  const summary = secured ? 'Target secured even with 0% on the remaining work.'
    : !reachable ? 'Target out of reach. The highest possible grade is ' + show(best) + '.'
    : required + ' needed across the remaining ' + left / 10000 + '%.';
  const scenario = (score, label) => {
    const result = earned + left * score;
    const gap = Math.abs(result - goal) / 1e10;
    const distance = gap < 0.01 ? 'Under 0.01' : gap.toFixed(2);
    return [label, show(result), score / 10000 + '%', !gap ? 'On target'
      : distance + ' pts ' + (result > goal ? 'above' : 'below')];
  };
  const rows = [['Target', target.trim() + '%', reachable ? required : 'Above 100%', secured ? 'Secured' : reachable ? 'Possible' : 'Out of reach']];
  const facts = [['Minimum final', show(earned)], ['Maximum final', show(best)]];
  let advice = 'Enter a planned average to see your projected grade and distance from the target.';
  if (forecast !== null) {
    const plan = scenario(forecast, 'Your plan');
    rows.push(plan);
    facts.unshift(['Projected final', plan[1]]);
    advice = 'At ' + plan[2] + ' on remaining work, your projection is ' + plan[3].toLowerCase() + (plan[3] === 'On target' ? '.' : ' target.');
  }
  for (const score of [60, 75, 90, 100]) {
    if (score * 10000 !== forecast) rows.push(scenario(score * 10000, 'Scenario'));
  }
  return {
    summary, plan: { facts, gauge: [filled / 10000 + '% of course weight graded', filled, full], advice },
    note: 'The required average rounds up to the next hundredth when needed. Projections display rounded grades. Status uses exact weights before rounding.',
    columns: ['Case', 'Overall grade', 'Average on remaining work', 'Status'], rows
  };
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
    },
    {
      "id": "planned",
      "label": "Planned remaining average (%)",
      "kind": "number",
      "help": "Optional. Try a score from 0 to 100."
    }
  ],
  "sample": {
    "input": "Labs,30,90\nAssignments,40,80",
    "target": "85",
    "planned": "88"
  }
}, solve };
