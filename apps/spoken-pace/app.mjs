const duration=seconds=>{
  const fixed=Math.round(seconds);
  return Math.floor(fixed/60)+':'+String(fixed%60).padStart(2,'0');
};
export function solve({script,wpm,limit}) {
  const pace=Number(wpm), target=Number(limit);
  if (!script.trim()||!Number.isFinite(pace)||pace<30||pace>500||!Number.isFinite(target)||target<=0||target>720) throw new Error('Enter a script, a reading pace from 30 to 500 words per minute, and a positive target.');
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
  let seconds=0,words=0;
  const rows=parts.map(({name,text})=>{
    let pause=0;
    const content=text.join('\n').replace(/\[pause\s+(\d{1,3}(?:\.\d{1,2})?)s\]/gi,(_,value)=>{pause+=Number(value);return ' ';});
    const amount=[...segmenter.segment(content)].filter(s=>s.isWordLike).length;
    const span=amount*60/pace+pause;
    words+=amount; seconds+=span;
    return [name,amount,pause,duration(span)];
  });
  const delta=target*60-seconds;
  const note=Math.abs(delta)<0.5?'The estimate matches your target.':duration(Math.abs(delta))+(delta>0?' under the target.':' over the target.');
  return {summary:words+' words · about '+duration(seconds),note,columns:['Section','Words','Pause seconds','Estimated time'],rows};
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
