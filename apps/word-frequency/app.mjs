export function solve({text,stops,locale,limit,size="1"}) {
  const max=Number(limit);
  if (!text.trim()||text.length>200_000||!Number.isInteger(max)||max<1||max>200) throw new Error('Use a nonempty draft up to 200,000 characters and 1 to 200 result rows.');
  let segmenter;
  try {segmenter=new Intl.Segmenter(locale.trim()||undefined,{granularity:'word'});}
  catch {throw new Error('Use a valid language tag such as en or es.');}
  const language=segmenter.resolvedOptions().locale;
  const ignored=new Set(stops.split(/\r?\n/).map(word=>word.trim().normalize('NFC').toLocaleLowerCase(language)).filter(Boolean));
  const width = Number(size);
  if (![1,2,3].includes(width)) throw new Error('Choose a word or phrase length.');
  const tally = new Map();
  const sentences = new Intl.Segmenter(language,{granularity:'sentence'});
  let total = 0;
  for (const sentence of sentences.segment(text)) {
    const window = [];
    for (const part of segmenter.segment(sentence.segment)) {
      if (!part.isWordLike) {
        if (/\S|[\r\n]/u.test(part.segment)) window.length = 0;
        continue;
      }
      const word = part.segment.normalize('NFC').toLocaleLowerCase(language);
      if (ignored.has(word)) { window.length = 0; continue; }
      window.push({word, start: sentence.index + part.index});
      if (window.length < width) continue;
      const term = window.map(item=>item.word).join(' ');
      const record = tally.get(term) || {count:0, start:window[0].start, end:sentence.index+part.index+part.segment.length};
      record.count++;
      tally.set(term,record);
      total++;
      window.shift();
    }
  }
  const ranked = [...tally].sort((a,b)=>b[1].count-a[1].count||a[0].localeCompare(b[0],language)).slice(0,max);
  const rows = ranked.map(([term,{count}])=>[term,count,(100*count/total).toFixed(1)+'%']);
  const locations = ranked.map(([,record])=>({field:'text',start:record.start,end:record.end,label:'First use · '+record.count+' total'}));
  return {
    summary: total + (width===1?' words':' phrases') + ' included · ' + tally.size + ' distinct',
    locations,
    note: 'Shares use every included occurrence. Phrases overlap and stop at punctuation, line breaks or ignored words.',
    plan: {facts:[['Words per term',width],['Shown',rows.length],['Repeated terms',[...tally.values()].filter(item=>item.count>1).length]],
      advice: rows.length ? 'Review the first use of each term in frequency order.' : 'No terms matched. Try a shorter phrase or fewer ignored words.'},
    columns:[width===1?'Word':'Phrase','Count','Share'],rows
  };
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
    },
    {
      "id": "size",
      "label": "Count by",
      "initial": "1",
      "options": [
        [
          "1",
          "Single words"
        ],
        [
          "2",
          "Two-word phrases"
        ],
        [
          "3",
          "Three-word phrases"
        ]
      ]
    }
  ],
  "sample": {
    "text": "Blue lake path. Blue lake trail. A quiet lake path.",
    "stops": "a\nto",
    "locale": "en",
    "limit": "8",
    "size": "2"
  }
}, solve };
