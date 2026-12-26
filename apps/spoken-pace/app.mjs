const duration=seconds=>{
  const fixed=Math.round(seconds);
  return Math.floor(fixed/60)+':'+String(fixed%60).padStart(2,'0');
};
export function solve({script,wpm,limit}) {
  const pace=Number(wpm), target=Number(limit);
  if (!script.trim()||!Number.isFinite(pace)||pace<30||pace>500||!Number.isFinite(target)||target<=0||target>720) throw new Error('Enter a script, a reading pace from 30 to 500 words per minute, and a positive target of up to 720 minutes.');
  const parts=[];
  let part={name:'Opening',text:[]};
  for (const line of script.split(/\r?\n/)) {
    if (/^#\s+/.test(line)) {
      if (part.text.join('').trim()) parts.push(part);
      part={name:line.replace(/^#\s+/,'').trim(),text:[]};
    } else part.text.push(line);
  }
  if (part.text.join('').trim()) parts.push(part);
  if (!parts.length||parts.length>300) throw new Error('Use 1 to 300 nonempty sections.');
  const segmenter=new Intl.Segmenter(undefined,{granularity:'word'});
  let seconds = 0, words = 0, pauseTicks = 0;
  const rows = parts.map(({ name, text }) => {
    let ticks = 0;
    const content = text.join('\n').replace(/\[pause\s+(\d{1,3}(?:\.\d{1,2})?)s\]/gi, (_, value) => {
      ticks += Math.round(Number(value) * 100);
      return ' ';
    });
    let amount = 0;
    for (const segment of segmenter.segment(content)) if (segment.isWordLike) amount++;
    const start = seconds;
    pauseTicks += ticks;
    words += amount;
    seconds = words * 60 / pace + pauseTicks / 100;
    return [name, amount, ticks / 100, duration(seconds - start), duration(start), duration(seconds)];
  });
  const targetSeconds = target * 60;
  const speaking = targetSeconds - pauseTicks / 100;
  const budget = Math.max(0, Math.floor(speaking * pace / 60 + 1e-9));
  const difference = budget - words;
  const delta = targetSeconds - seconds;
  const interval = Math.abs(delta) < 1 ? 'less than 1 second' : duration(Math.abs(Math.round(targetSeconds) - Math.round(seconds)));
  const used = seconds / targetSeconds * 100;
  const status = Math.abs(delta) < 1e-9 ? 'on target' : interval + (delta > 0 ? ' under' : ' over');
  const facts = [['Word budget', budget], ['Pauses', duration(pauseTicks / 100)], ['Target', targetSeconds < 1 ? 'Under 1 sec' : duration(targetSeconds)]];
  let advice;
  if (speaking < -1e-9 || (speaking <= 1e-9 && words)) {
    advice = 'Pauses alone use the entire target or more. Shorten the pauses or allow more time.';
  } else if (difference < 0) {
    const minimum = Math.ceil(words * 60 / speaking - 1e-9);
    advice = 'Cut ' + (-difference) + (difference === -1 ? ' word' : ' words') + ' at this pace';
    advice += minimum > 500 ? ' or extend the target.' : ' or rehearse at ' + minimum + ' words per minute or faster.';
  } else {
    advice = difference ? 'Room for ' + difference + ' more word' + (difference === 1 ? '' : 's') + ' at this pace.' : 'You have used the full word budget.';
  }
  return {
    summary: words + ' words · about ' + duration(seconds) + ' · ' + status,
    plan: { facts, advice, gauge: ['Time used · ' + (used > 9999 ? 'over 9999' : Math.round(used)) + '% of target', seconds, targetSeconds] },
    note: 'Start and end cues use minutes and seconds, rounded after adding pauses. The budget excludes all pause time.',
    columns: ['Section', 'Words', 'Pause seconds', 'Estimated time', 'Start cue', 'End cue'], rows
  };
}

export const app = { ...{
  "slug": "spoken-pace",
  "title": "Spoken Pace",
  "theme": "earth",
  "action": "Estimate read time",
  "description": "Estimate spoken time per script section using your reading pace and planned pauses.",
  "fields": [
    {
      "id": "script",
      "label": "Script text",
      "kind": "area",
      "file": ".txt,.md",
      "help": "Use # to name a section and [pause 15s] to insert a pause."
    },
    {
      "id": "wpm",
      "label": "Words per minute",
      "kind": "number",
      "initial": "140"
    },
    {
      "id": "limit",
      "label": "Target minutes",
      "kind": "number",
      "initial": "5"
    }
  ],
  "sample": {
    "script": "# Intro\nWelcome to our workshop. [pause 5s]\n# Demo\nWatch the paper bend now.",
    "wpm": "120",
    "limit": "1"
  }
}, solve };
