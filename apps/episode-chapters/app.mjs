import { columnIndex, table } from './common.mjs';

function timestamp(value) {
  const text = value.trim();
  if (/^\d{1,6}(?:\.\d{1,3})?$/.test(text)) return Number(text);
  if (!/^(?:\d{1,2}:)?\d{1,3}:\d{2}(?:\.\d{1,3})?$/.test(text)) return NaN;
  const components = text.split(':').map(Number);
  const right = components.pop();
  const middle = components.pop();
  const hours = components.pop();
  if (right >= 60 || (hours !== undefined && middle >= 60)) return NaN;
  return right + middle * 60 + (hours ?? 0) * 3600;
}

function optionalUrl(value, record) {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    if (value.length > 2048 || !['https:','http:'].includes(url.protocol) || url.username || url.password) throw new Error();
    return url.href;
  } catch {
    throw new Error('Use a public HTTP or HTTPS URL on record ' + record + '.');
  }
}

function clock(value) {
  const milliseconds = Math.round(value * 1000);
  const minutes = Math.floor(milliseconds / 60000);
  const seconds = ((milliseconds % 60000) / 1000).toFixed(3).replace(/\.?0+$/,'');
  return minutes + ':' + (Number(seconds) < 10 ? '0' : '') + seconds;
}

export function solve({ title, runtime, source, format = 'json' }) {
  const data = table(source,'The chapter CSV');
  const timeColumn = columnIndex(data.columns,'Start');
  const titleColumn = columnIndex(data.columns,'Title');
  const linkColumn = data.columns.indexOf('Link');
  const imageColumn = data.columns.indexOf('Image');
  const total = timestamp(runtime);
  if (!Number.isFinite(total) || total <= 0 || total > 172800) {
    throw new Error('Enter a runtime between zero and 48 hours, using seconds or a timestamp.');
  }
  if (title.trim().length > 160 || !data.rows.length || data.rows.length > 250) {
    throw new Error('Use an episode title up to 160 characters and 1 to 250 chapters.');
  }
  let previous = -1;
  const chapters = data.rows.map((values,index) => {
    const record = index + 2;
    const startTime = timestamp(values[timeColumn]);
    const title = values[titleColumn].trim();
    if (!Number.isFinite(startTime) || startTime >= total || startTime <= previous || !title || title.length > 160) {
      throw new Error('Check the chapter title and increasing start time on record ' + record + '.');
    }
    previous = startTime;
    const url = optionalUrl(values[linkColumn], record);
    const img = optionalUrl(values[imageColumn], record);
    return { startTime, title, ...(url ? { url } : {}), ...(img ? { img } : {}) };
  });
  const rows = chapters.map(({ startTime,title,url,img },index) => [
    clock(startTime),title,clock((chapters[index + 1]?.startTime ?? total) - startTime),url ?? '',img ?? ''
  ]);
  const json = { version:'1.2.0', ...(title.trim() ? { title:title.trim() } : {}), chapters };
  return {
    review:rows.map(([time,text,length,url,img],i)=>({title:'Chapter '+(i+1)+' · '+time,text,detail:length+' long'+(url?' · link':'')+(img?' · artwork':''),warning:i===0&&chapters[0].startTime?'Starts after zero':''})),
    summary: chapters.length + (chapters.length === 1 ? ' chapter · ' : ' chapters · ') + clock(total) + ' episode',
    note: format==='txt'?'The text list contains start times and titles. Choose JSON to keep links and artwork.':chapters[0].startTime ? 'The first chapter begins after the start of the episode.' :
      'Starts and lengths are shown as minutes and seconds. The JSON uses seconds and follows Podcasting 2.0.',
    columns: ['Start','Chapter','Length','Chapter link','Artwork URL'],
    rows,
    artifact: format==='txt' ? {extension:'txt',type:'text/plain;charset=utf-8',
      body:rows.map(([start,label])=>start+' '+label.replace(/\s+/g,' ')).join('\n')+'\n'} : { extension:'json', body:JSON.stringify(json,null,2) + '\n', type:'application/json+chapters' }
  };
}

export const app = {
  slug:'episode-chapters', title:'Episode Chapters', theme:'plum', layout:'wide', action:'Build chapter file',
  description:'Validate podcast chapter times against your episode length and export a Podcasting 2.0 JSON chapter file.',
  fields:[
    {id:'title',label:'Episode title (optional)'},
    {id:'runtime',label:'Episode runtime',help:'Enter seconds or a timestamp such as 38:45.'},
    {id:'source',label:'Chapter list CSV',kind:'area',rows:7,file:'.csv',
      help:'Use Start and Title columns. Add optional Link and Image columns for chapter URLs.'},
    {id:'format',label:'Chapter download',initial:'json',options:[['json','Podcast JSON'],['txt','Timestamped text list']]}
  ],
  sample:{format:'json',title:'Workshop interview',runtime:'28:45',
    source:'Start,Title,Link,Image\n0:00,Welcome,,\n3:15.5,Working with clients,https://example.com/resources,\n17:40,Listener questions,,'},
  solve
};
