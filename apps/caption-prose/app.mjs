const time='(\\d{2}):([0-5]\\d):([0-5]\\d),(\\d{3})';
const timing=new RegExp('^'+time+'\\s+-->\\s+'+time+'(?:\\s+.*)?$');
const ticks=fields=>((Number(fields[0])*60+Number(fields[1]))*60+Number(fields[2]))*1000+Number(fields[3]);
export function solve({input,gap,stamps='off'}) {
  const threshold=Number(gap)*1000;
  if (!input.trim()||!gap.trim()||!Number.isFinite(threshold)||threshold<0||threshold>60_000) throw new Error('Provide SRT captions and a paragraph gap from 0 to 60 seconds.');
  const blocks=input.trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/);
  const sections=[], metadata=[];
  let previous=[],lastEnd=-Infinity,lastStart=-1;
  for (const [index,block] of blocks.entries()) {
    const [id,range,...words]=block.split('\n');
    const match=range?.trim().match(timing);
    if (!/^\d+$/.test(id.trim())||!match||!words.length||words.length>250) throw new Error('Check SRT block '+(index+1)+'.');
    const start=ticks(match.slice(1,5)),end=ticks(match.slice(5,9));
    if (end<=start||start<lastStart) throw new Error('Cue '+(index+1)+' has an invalid time range or is out of sequence.');
    const current=words.map(line=>line.replace(/<\/?(?:i|b|u|s|font)(?:\s[^>]*)?>/gi,'').trim()).filter(Boolean);
    if (start-lastEnd>threshold||!sections.length) {
      sections.push([]);
      metadata.push({stamp:range.trim().split(/\s/)[0],block:index});
      previous=[];
    }
    let skip=0;
    for (let n=Math.min(previous.length,current.length);n>0;n--) {
      if (previous.slice(-n).every((line,i)=>line===current[i])) {skip=n;break;}
    }
    sections.at(-1).push(...current.slice(skip));
    previous=current;
    lastStart=start;lastEnd=Math.max(lastEnd,end);
  }
  const review=[];
  const paragraphs=[];
  for(const [i,lines] of sections.entries()) {
    if (!lines.length) continue;
    const {stamp,block}=metadata[i];
    const text=lines.join(' ');
    review.push({block,title:'Section '+(review.length+1)+' · '+stamp,text});
    paragraphs.push((stamps==='on'?'['+stamp+'] ':'')+text);
  }
  if (!paragraphs.length) throw new Error('No readable caption text was found.');
  const body=paragraphs.join('\n\n')+'\n';
  return {review,summary:blocks.length+' captions · '+paragraphs.length+' transcript sections',columns:['Section','Text'],
    rows:paragraphs.map((text,i)=>[i+1,text]),artifact:{extension:'txt',body,type:'text/plain;charset=utf-8'}};
}
export const app = { ...{
  "slug": "caption-prose",
  "title": "Caption Prose",
  "theme": "berry",
  "action": "Create transcript",
  "description": "Turn SRT captions into a readable transcript, joining brief gaps and removing repeated roll-up lines.",
  "fields": [
    {
      "id": "input",
      "label": "Captions",
      "kind": "area",
      "file": ".srt,.txt"
    },
    {
      "id": "gap",
      "label": "Paragraph gap in seconds",
      "kind": "number",
      "initial": "2"
    },
    {
      "id": "stamps",
      "label": "Paragraph timestamps",
      "initial": "off",
      "options": [
        [
          "off",
          "Plain transcript"
        ],
        [
          "on",
          "Include start times"
        ]
      ]
    }
  ],
  "sample": {
    "input": "1\n00:00:01,000 --> 00:00:02,000\nWelcome to the tour.\n\n2\n00:00:02,000 --> 00:00:04,000\nWelcome to the tour.\nWe start downstairs.\n\n3\n00:00:09,000 --> 00:00:10,000\nTake the left door.",
    "gap": "2",
    "stamps": "off"
  }
}, solve };
