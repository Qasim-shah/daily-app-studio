const clock='(\\d{2}):([0-5]\\d):([0-5]\\d),(\\d{3})';
const timeline=new RegExp('^'+clock+'\\s+-->\\s+'+clock+'(.*)$');
const parse=parts=>((Number(parts[0])*60+Number(parts[1]))*60+Number(parts[2]))*1000+Number(parts[3]);
function label(ms) {
  return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
}
export function solve({input,offset,since='0'}) {
  if (!input.trim()) throw new Error('Paste SRT captions or select a file.');
  if (!/^[-+]?\d+(?:\.\d{1,3})?$/.test(offset.trim()) || Math.abs(Number(offset))>86400) throw new Error('Enter an offset of up to 86,400 seconds, with up to three decimal places.');
  if (!/^\d+(?:\.\d{1,3})?$/.test(since.trim())||Number(since)>=360000) throw new Error('Enter a starting point in seconds below 100 hours, with up to three decimal places.');
  const cut=Math.round(Number(since)*1000);
  const review=[];
  const change=Math.round(Number(offset)*1000);
  const blocks=input.trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/);
  const records=[];
  const rows=[];
  let dropped=0, lastStart=-1, latestEnd=0;
  for (const [index,block] of blocks.entries()) {
    const [id,timing,...caption]=block.split('\n');
    const match=timing?.trim().match(timeline);
    if (!/^\d+$/.test(id.trim()) || !match || !caption.length) throw new Error('Invalid SRT structure in block '+(index+1)+'.');
    const start=parse(match.slice(1,5));
    const end=parse(match.slice(5,9));
    if (end<=start) throw new Error('Block '+(index+1)+' ends before it starts.');
    const adjustment=start>=cut ? change : 0;
    const entry={title:'Cue '+id.trim()+' · '+label(start),block:index,text:caption.join('\n')};
    review.push(entry);
    if (end+adjustment<=0) { entry.warning='Dropped · ends at or before zero';dropped++;continue; }
    const from=label(Math.max(0,start+adjustment));
    if (end+adjustment>=360000000) throw new Error('The retimed file would exceed 99 hours.');
    const until=label(end+adjustment);
    entry.detail=(start<cut?'Unchanged · ':'Output · ')+from+' → '+until;
    if (start+adjustment<0) entry.warning='Clipped at zero';
    const newStart=Math.max(0,start+adjustment);
    const issue=newStart<lastStart?'Out of order after shift':newStart<latestEnd?'Overlaps an earlier cue after shift':'';
    if (issue) entry.warning=[entry.warning,issue].filter(Boolean).join(' · ');
    lastStart=newStart;
    latestEnd=Math.max(latestEnd,end+adjustment);
    rows.push([id.trim(),label(start),from,until]);
    records.push([records.length+1,from+' --> '+until+match[9],...caption].join('\n'));
  }
  return {review,summary:rows.length+' cues exported · '+dropped+' dropped',note:'Only cues starting at or after '+label(cut)+' move. Cues ending at or before zero drop. Check the join for overlaps.',
    columns:['Original cue','Original start','New start','New end'],rows,
    artifact:records.length?{extension:'srt',body:records.join('\n\n')+'\n',type:'application/x-subrip;charset=utf-8'}:null};
}

export const app = { ...{
  "slug": "cue-shift",
  "title": "Cue Shift",
  "theme": "berry",
  "action": "Shift subtitles",
  "description": "Move all cues in an SRT file earlier or later and download the retimed file.",
  "fields": [
    {
      "id": "input",
      "label": "SRT captions",
      "kind": "area",
      "file": ".srt,.txt"
    },
    {
      "id": "offset",
      "label": "Offset in seconds",
      "initial": "0",
      "help": "Use a negative value to make captions appear earlier."
    },
    {
      "id": "since",
      "label": "Shift from (seconds)",
      "initial": "0",
      "help": "Earlier cues keep their original times."
    }
  ],
  "sample": {
    "input": "1\n00:00:01,000 --> 00:00:03,000\nWelcome.\n\n2\n00:00:08,000 --> 00:00:10,500\nRoll credits.",
    "offset": "-2",
    "since": "0"
  }
}, solve };
