import {csvRows} from './common.mjs';
function timestamp(text) {
  const match=text?.trim().match(/^(?:(\d{2}):)?([0-5]\d):([0-5]\d)\.(\d{3})$/);
  if (!match) throw new Error('Use MM:SS.mmm or HH:MM:SS.mmm for each time.');
  const hours=match[1]||'00';
  return {label:hours+':'+match[2]+':'+match[3]+'.'+match[4],time:((Number(hours)*60+Number(match[2]))*60+Number(match[3]))*1000+Number(match[4])};
}
export function solve({input,policy='keep'}) {
  const records=csvRows(input).map(([begin,end,raw,...extra],i)=>{
    const start=timestamp(begin),stop=timestamp(end),text=raw?.trim().replace(/\r\n?/g,'\n');
    if (!text||extra.length||start.time>=stop.time||/\n[ \t]*\n/.test(text)) {
      throw new Error('Cue '+(i+1)+' needs a positive duration and text without blank lines.');
    }
    return {start,stop,text};
  }).sort((a,b)=>a.start.time-b.start.time);
  const review=[];
  let overlaps=0;
  const rows=records.map(({start,stop,text},index)=>{
    const next=records[index+1]?.start;
    const overlapsNext=next && next.time<stop.time;
    const trim=overlapsNext && policy==='trim';
    if (trim && start.time===next.time) throw new Error('Simultaneous cues cannot be trimmed to a positive duration. Keep overlaps or adjust the start times.');
    const end=trim?next:stop;
    const warning=overlapsNext?(trim?'Trimmed to the next start':'Overlaps the next cue'):'';
    if (overlapsNext) overlaps++;
    review.push({title:start.label+' → '+end.label,text,detail:((end.time-start.time)/1000).toFixed(3)+' seconds',warning});
    return [start.label,end.label,text];
  });
  const encoded=rows.map(([start,stop,text])=>start+' --> '+stop+'\n'+text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'));
  return {review,summary:rows.length+' WebVTT cues',note:overlaps+(policy==='trim'?' overlapping ends trimmed.':' overlaps kept. Check flagged cues before export.'),columns:['Starts','Ends','Caption'],rows,
    artifact:{extension:'vtt',body:'WEBVTT\n\n'+encoded.join('\n\n')+'\n',type:'text/vtt;charset=utf-8'}};
}

export const app = { ...{
  "slug": "webvtt-draft",
  "title": "WebVTT Draft",
  "theme": "berry",
  "action": "Build caption file",
  "description": "Turn a timed cue list into a browser-ready WebVTT caption file.",
  "fields": [
    {
      "id": "input",
      "label": "Timed cues",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One start, end, and caption per line. Use MM:SS.mmm or HH:MM:SS.mmm."
    },
    {
      "id": "policy",
      "label": "Overlapping captions",
      "initial": "keep",
      "options": [
        [
          "keep",
          "Keep and flag"
        ],
        [
          "trim",
          "Trim ends to next start"
        ]
      ]
    }
  ],
  "sample": {
    "input": "00:01.000,00:03.250,Intro & welcome\n00:04.500,00:07.000,Next section",
    "policy": "keep"
  }
}, solve };
