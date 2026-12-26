import { columnIndex, table, csv } from './common.mjs';

export function solve({ turns, roster, format = 'txt' }) {
  const transcript = table(turns,'The transcript');
  const timeColumn = columnIndex(transcript.columns,'Time');
  const speakerColumn = columnIndex(transcript.columns,'Speaker');
  const textColumn = columnIndex(transcript.columns,'Text');
  if (!transcript.rows.length || transcript.rows.length > 2000) throw new Error('Use a transcript with 1 to 2,000 turns.');
  const names = new Map();
  const hasRoster = Boolean(roster.trim());
  if (hasRoster) {
    const list = table(roster,'The speaker roster');
    const code = columnIndex(list.columns,'Code');
    const name = columnIndex(list.columns,'Name');
    for (const [index,row] of list.rows.entries()) {
      const key = row[code].trim();
      const value = row[name].trim();
      if (!key || !value || value.length > 150 || /[\r\n]/.test(value) || names.has(key)) {
        throw new Error('Use a unique code and a one-line name on roster record ' + (index + 2) + '.');
      }
      names.set(key,value);
    }
  }
  const tally = new Map();
  let unassigned = 0;
  const text = [], review = [], mapped = [['Time','Original label','Speaker','Text','Status']];
  for (const [index,row] of transcript.rows.entries()) {
    const time = row[timeColumn].trim();
    const code = row[speakerColumn].trim();
    const content = row[textColumn].trim();
    if (!time || !content || time.length > 40 || /[\r\n]/.test(time) || /[\r\n]/.test(code)) {
      throw new Error('Check time, speaker code, and text on transcript record ' + (index + 2) + '.');
    }
    const label = names.get(code) ?? (code || '(Unassigned speaker)');
    const warning = !code ? 'Missing speaker' : hasRoster && !names.has(code) ? 'Unmapped code' : '';
    if (warning) unassigned++;
    review.push({title:time+' · '+label,text:content,detail:'Turn '+(index+1),warning});
    mapped.push([time,code,label,content,warning||'Ready']);
    tally.set(code,(tally.get(code) ?? 0) + 1);
    text.push('[' + time + '] ' + label + '\n' + content);
  }
  const rows = [...tally].map(([code,count])=>[
    code || '(Blank)',names.get(code) ?? '—',count,!code ? 'Missing speaker' : names.has(code) ? 'Mapped' : 'Original label kept'
  ]);
  const body = text.join('\n\n') + '\n';
  return {
    summary: transcript.rows.length + (transcript.rows.length === 1 ? ' turn · ' : ' turns · ') + unassigned + ' to review',
    columns:['Original label','Mapped name','Turns','Finding'],
    review,rows,preview:body,
    note:format==='csv'?'The full CSV contains every transcript turn. Filtering applies to the speaker summary.':'The full transcript preserves turn order.',
    artifact:format==='csv'?{extension:'csv',body:csv(mapped),type:'text/csv;charset=utf-8'}:{extension:'txt',body,type:'text/plain;charset=utf-8'}
  };
}

export const app = {
  slug:'speaker-handoff',title:'Speaker Handoff',theme:'blue',layout:'wide',action:'Prepare transcript',
  description:'Replace transcript speaker codes with preferred names and review unlabeled turns before export.',
  fields:[
    {id:'turns',label:'Transcript turns CSV',kind:'area',rows:7,file:'.csv',help:'Use Time, Speaker, and Text columns.'},
    {id:'roster',label:'Speaker roster CSV (optional)',kind:'area',rows:5,file:'.csv',help:'Map the original speaker Code to a preferred Name.'},
    {id:'format',label:'Transcript download',initial:'txt',options:[['txt','Plain text'],['csv','CSV with speaker review status']]}
  ],
  sample:{format:'txt',turns:'Time,Speaker,Text\n00:00,A,Welcome to the workshop.\n00:06,B,Thanks for inviting me.\n00:27,A,What did you learn?\n00:34,,The first test was useful.',
    roster:'Code,Name\nA,Sam Rivera\nB,Lee Park'},
  solve
};
