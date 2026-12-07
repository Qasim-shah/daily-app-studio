const DATE=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/i;
export function solve({input,zone}) {
  const lines=input.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if (!lines.length||lines.length>3000) throw new Error('Enter 1 to 3,000 timestamps.');
  let format;
  try { format=new Intl.DateTimeFormat('en-CA',{timeZone:zone.trim(),year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'}); }
  catch { throw new Error('Enter a valid IANA time zone such as America/Detroit.'); }
  let count=0;
  const rows=lines.map(line=>{
    const match=line.match(DATE);
    const utc=Date.parse(line);
    const midnight=match?Date.parse(match[1]+'T00:00:00Z'):NaN;
    if (!match||!Number.isFinite(utc)||!Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==match[1]) return [line,'','','Needs ISO timestamp'];
    count++;
    const view=Object.fromEntries(format.formatToParts(utc).map(({type,value})=>[type,value]));
    const local=view.year+'-'+view.month+'-'+view.day+' '+view.hour+':'+view.minute+':'+view.second+' '+view.timeZoneName;
    return [line,new Date(utc).toISOString(),local,'Converted'];
  });
  return {summary:count+' converted · '+(rows.length-count)+' needs review',columns:['Input','UTC','Destination time','Status'],rows};
}

export const app = { ...{
  "slug": "timestamp-desk",
  "title": "Timestamp Desk",
  "theme": "blue",
  "action": "Convert timestamps",
  "description": "Normalize offset-bearing timestamps to UTC and show their wall time in a chosen time zone.",
  "fields": [
    {
      "id": "input",
      "label": "Timestamp lines",
      "kind": "area",
      "file": ".txt",
      "help": "One ISO 8601 timestamp per line, with Z or an explicit offset."
    },
    {
      "id": "zone",
      "label": "Destination zone",
      "initial": "America/Detroit"
    }
  ],
  "sample": {
    "input": "2026-12-07T09:00:00-05:00\n2026-12-07T21:30:00+01:00\nnot a date",
    "zone": "America/Detroit"
  }
}, solve };
