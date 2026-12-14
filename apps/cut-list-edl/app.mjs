import { columnIndex,table } from './common.mjs';

function parse(tc,rate) {
  if (!/^\d{2}:\d{2}:\d{2}:\d{2}$/.test(tc)) return NaN;
  const [hour,minute,second,frame]=tc.split(':').map(Number);
  if (hour>23 || minute>59 || second>59 || frame>=rate) return NaN;
  return ((hour*60+minute)*60+second)*rate+frame;
}
function format(frames,rate) {
  const whole=Math.floor(frames/rate);
  return [Math.floor(whole/3600),Math.floor(whole/60)%60,whole%60,frames%rate]
    .map(value=>String(value).padStart(2,'0')).join(':');
}

export function solve({ title,start,rate,cuts }) {
  const fps=Number(rate);
  const name=title.trim()||'Cut list';
  if (![24,25,30].includes(fps) || !/^[ -~]{1,80}$/.test(name)) {
    throw new Error('Choose a frame rate and use an ASCII project title up to 80 characters.');
  }
  let record=parse(start.trim(),fps);
  if (!Number.isFinite(record)) throw new Error('Enter a valid non-drop timeline start timecode.');
  const initial=record;
  const data=table(cuts,'The cut list CSV');
  const columns=['Reel','In','Out'].map(name=>columnIndex(data.columns,name));
  const clipColumn=data.columns.indexOf('Clip');
  if (!data.rows.length || data.rows.length>999) throw new Error('Provide 1 to 999 video cuts.');
  const events=[], rows=[];
  for (const [index,row] of data.rows.entries()) {
    const [reel,from,to]=columns.map(column=>row[column].trim());
    const description=row[clipColumn]?.trim()??'';
    const fromFrame=parse(from,fps),toFrame=parse(to,fps);
    if (!/^[A-Za-z0-9_-]{1,8}$/.test(reel) || !Number.isFinite(fromFrame) || !Number.isFinite(toFrame) ||
        fromFrame>=toFrame || description.length>120 || /[^ -~]/.test(description)) {
      throw new Error('Check the reel, clip name and source timecodes on record '+(index+2)+'.');
    }
    const next=record+toFrame-fromFrame;
    if (next>=fps*86400) throw new Error('Timeline ends after the 24-hour timecode range.');
    const number=String(index+1).padStart(3,'0');
    const recordIn=format(record,fps),recordOut=format(next,fps);
    events.push(number+'  '+reel.toUpperCase().padEnd(8,' ')+' V     C        '+[from,to,recordIn,recordOut].join(' '));
    if (description) events.push('* FROM CLIP NAME: '+description);
    events.push('');
    rows.push([number,reel,description,from,to,recordIn,recordOut]);
    record=next;
  }
  const body=['TITLE: '+name,'FCM: NON-DROP FRAME','',...events].join('\r\n');
  return {
    summary:rows.length+(rows.length===1?' cut · ':' cuts · ')+(record-initial)+' frames',
    note:'The timeline consists of consecutive video cuts at the selected non-drop rate. Source out points are exclusive.',
    columns:['Cut','Reel','Clip','Source in','Source out','Timeline in','Timeline out'],
    rows,
    artifact:{extension:'edl',body,type:'text/plain;charset=utf-8'}
  };
}
export const app={
  slug:'cut-list-edl',title:'Cut List EDL',theme:'plum',layout:'wide',action:'Build edit decision list',
  description:'Turn source in and out points into a single-track CMX 3600 edit decision list with consecutive timeline positions.',
  fields:[
    {id:'title',label:'Timeline title'},
    {id:'start',label:'Timeline start timecode',initial:'01:00:00:00'},
    {id:'rate',label:'Non-drop frames per second',initial:'24',options:[['24','24 fps'],['25','25 fps'],['30','30 fps']]},
    {id:'cuts',label:'Cut list CSV',kind:'area',rows:7,file:'.csv',help:'Use Reel, In, Out and optional Clip columns. Enter HH:MM:SS:FF timecodes.'}
  ],
  sample:{title:'Workshop interview',start:'01:00:00:00',rate:'24',
    cuts:'Reel,In,Out,Clip\nCAM_A,00:00:12:00,00:00:15:12,Introduction\nCAM_B,00:00:03:00,00:00:07:00,Wide angle'},solve
};
