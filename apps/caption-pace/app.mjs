const time='(\\d{2,3}):([0-5]\\d):([0-5]\\d),(\\d{3})';
const timestamp=new RegExp('^'+time+'\\s*-->\\s*'+time+'(?:\\s+.*)?$');
const milliseconds=([h,m,s,ms])=>((Number(h)*60+Number(m))*60+Number(s))*1000+Number(ms);

function visible(line) {
  const escaped={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
  return line.replace(/<\/?(?:i|b|u|s|font)(?:\s[^>]*)?>/gi,'')
    .replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(word,key)=>{
      const lower=key.toLowerCase();
      if (escaped[lower]) return escaped[lower];
      const point=lower.startsWith('#x')?Number.parseInt(lower.slice(2),16):Number(lower.slice(1));
      return Number.isInteger(point)&&point>0&&point<=0x10ffff?String.fromCodePoint(point):word;
    }).trim();
}
export function solve({ input,cps,characters }) {
  if (!input.trim()) throw new Error('Paste SRT captions or open a file.');
  const rateLimit=Number(cps),lineLimit=Number(characters);
  if (!cps.trim() || !Number.isFinite(rateLimit) || rateLimit<1 || rateLimit>100 ||
      !Number.isInteger(lineLimit) || lineLimit<1 || lineLimit>200) throw new Error('Enter valid pace and line length limits.');
  const blocks=input.trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/);
  if (blocks.length>5000) throw new Error('Use up to 5,000 cues.');
  const graphemes=new Intl.Segmenter(undefined,{granularity:'grapheme'});
  const review=[];
  let flagged=0;
  const rows=blocks.map((block,index)=>{
    const [id,range,...lines]=block.split('\n');
    const match=range?.trim().match(timestamp);
    if (!match || !/^\d+$/.test(id.trim()) || !lines.length) throw new Error('Check SRT block '+(index+1)+'.');
    const duration=(milliseconds(match.slice(5))-milliseconds(match.slice(1,5)))/1000;
    if (duration<=0) throw new Error('Use a positive time range on cue '+id+'.');
    const plain=lines.map(visible);
    const counts=plain.map(line=>{
      let total=0;
      for(const segment of graphemes.segment(line)) total++;
      return total;
    });
    const count=counts.reduce((sum,item)=>sum+item,0);
    const longest=counts.reduce((a,b)=>Math.max(a,b),0);
    const speed=count/duration;
    const notes=[];
    if (speed>rateLimit) notes.push('Reading rate');
    if (longest>lineLimit) notes.push('Line length');
    if (notes.length) flagged++;
    const extra=Math.max(0,count-Math.floor(rateLimit*duration+1e-8));
    const need=Math.max(0,Math.ceil((count/rateLimit-duration)*1000-1e-7))/1000;
    const advice=[];
    if (need) advice.push('Add '+need.toFixed(3)+' s at this pace or cut '+extra+' characters.');
    if (longest>lineLimit) advice.push('Rewrap the longest line by '+(longest-lineLimit)+' characters.');
    review.push({block:index,title:'Cue '+id.trim()+' · '+range.trim().split(' ')[0],text:plain.join('\n'),
      detail:speed.toFixed(2)+' characters/s · '+duration.toFixed(3)+' s',warning:advice.join(' ')});
    return [id.trim(),duration.toFixed(3),count,speed.toFixed(2),longest,extra,notes.join(' and ')||'Within limits',need.toFixed(3)];
  });
  return {
    review,
    summary:blocks.length+(blocks.length===1?' cue · ':' cues · ')+flagged+' to edit',
    note:'Counts use visible graphemes, including spaces within lines. “Characters over rate” estimates how much to shorten at the current duration.',
    columns:['Cue','Seconds','Visible characters','Characters per second','Longest line','Characters over rate','Finding','Extra seconds needed'],rows
  };
}
export const app={
  slug:'caption-pace',title:'Caption Pace',theme:'berry',layout:'wide',action:'Check caption readability',
  description:'Find SRT cues that exceed your reading-rate or line-length limits and estimate how much text to shorten.',
  fields:[
    {id:'input',label:'SRT captions',kind:'area',rows:8,file:'.srt,.txt'},
    {id:'cps',label:'Maximum characters per second',initial:'20'},
    {id:'characters',label:'Maximum characters per line',kind:'number',initial:'42'}
  ],
  sample:{cps:'20',characters:'30',input:'1\n00:00:00,000 --> 00:00:02,000\nWelcome in.\n\n2\n00:00:02,000 --> 00:00:03,000\n<i>The prototype arrived just before lunch.</i>\n\n3\n00:00:05,000 --> 00:00:08,000\nWe took notes.'},solve
};
