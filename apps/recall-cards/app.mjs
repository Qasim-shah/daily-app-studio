import {csv,csvRows} from './common.mjs';
export function solve({input}) {
  const cards=csvRows(input);
  if (cards.length>150||cards.some(card=>card.length!==2||card.some(text=>!text.trim()))) throw new Error('Use 1 to 150 cards, each with a prompt and an answer.');
  return {summary:cards.length+' cards ready',note:'Practice stays in this session. Retry missed cards after the round or download them as a separate deck.',
    practice:cards,artifact:{extension:'csv',body:csv(cards),type:'text/csv;charset=utf-8'}};
}

export const app = { ...{
  "slug": "recall-cards",
  "title": "Recall Cards",
  "theme": "green",
  "action": "Start card session",
  "description": "Study from a two-column CSV. Reveal one card at a time and retry cards you want to practice again.",
  "fields": [
    {
      "id": "input",
      "label": "Card deck",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One prompt and answer per line, without a header. Quote fields containing commas."
    }
  ],
  "sample": {
    "input": "Capital of Michigan?,Lansing\nDays in a leap year?,366\nLargest ocean?,Pacific"
  }
}, solve };
