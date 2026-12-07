export function solve({text,stops,locale,limit}) {
  const max=Number(limit);
  if (!text.trim()||text.length>200_000||!Number.isInteger(max)||max<1||max>200) throw new Error('Use a nonempty draft up to 200,000 characters and 1 to 200 result rows.');
  let segmenter;
  try {segmenter=new Intl.Segmenter(locale.trim()||undefined,{granularity:'word'});}
  catch {throw new Error('Use a valid language tag such as en or es.');}
  const language=segmenter.resolvedOptions().locale;
  const ignored=new Set(stops.split(/\r?\n/).map(word=>word.trim().normalize('NFC').toLocaleLowerCase(language)).filter(Boolean));
  const tally=new Map();
  let total=0;
  for (const part of segmenter.segment(text.normalize('NFC'))) {
    if (!part.isWordLike) continue;
    const word=part.segment.toLocaleLowerCase(language);
    if (ignored.has(word)) continue;
    tally.set(word,(tally.get(word)||0)+1);total++;
  }
  const rows=[...tally].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],language)).slice(0,max).map(([word,count])=>[word,count,(100*count/total).toFixed(1)+'%']);
  return {summary:total+' words included · '+tally.size+' distinct',
    note:'Shares use all included words, even if the report shows only the most frequent terms.',columns:['Word','Count','Share'],rows};
}

export const app = { ...{
  "slug": "word-frequency",
  "title": "Word Frequency",
  "theme": "berry",
  "action": "Count terms",
  "description": "Review common words in a draft with locale-aware tokenization and your own stop list.",
  "fields": [
    {
      "id": "text",
      "label": "Draft text",
      "kind": "area",
      "file": ".txt,.md"
    },
    {
      "id": "stops",
      "label": "Words to ignore",
      "kind": "area",
      "file": ".txt",
      "help": "One optional stop word per line."
    },
    {
      "id": "locale",
      "label": "Language tag",
      "initial": "en"
    },
    {
      "id": "limit",
      "label": "Report up to",
      "kind": "number",
      "initial": "30"
    }
  ],
  "sample": {
    "text": "Blue blue lake. A lake path goes to a hill trail.",
    "stops": "a\nto",
    "locale": "en",
    "limit": "8"
  }
}, solve };
