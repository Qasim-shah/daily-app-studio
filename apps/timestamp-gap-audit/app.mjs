import { columnIndex,csv,table } from './common.mjs';

function parse(value) {
  if (!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(value)) return NaN;
  const day=value.slice(0,10);
  const calendar=Date.parse(day+'T00:00:00Z');
  if (!Number.isFinite(calendar)||new Date(calendar).toISOString().slice(0,10)!==day) return NaN;
  return Date.parse(value);
}
export function solve({ source, interval, slack, anchor = '', report = 'findings' }) {
  const step = Number(interval) * 1000, error = Number(slack);
  if (!interval.trim() || !slack.trim() || !Number.isSafeInteger(step) || step < 1 || step > 86_400_000 ||
      !Number.isSafeInteger(error) || error < 0 || error * 2 >= step) {
    throw new Error('Use a positive interval up to a day and a tolerance below half an interval.');
  }
  const data = table(source, 'The samples CSV');
  const stamp = columnIndex(data.columns, 'Timestamp');
  if (data.rows.length < 2) throw new Error('Enter at least two timestamps.');
  const observed = data.rows.map((row, index) => {
    const time = parse(row[stamp].trim());
    if (!Number.isFinite(time)) throw new Error('Use an ISO timestamp with an explicit offset on record ' + (index + 2) + '.');
    return { time, record: index + 2 };
  }).sort((a, b) => a.time - b.time);
  const base = anchor.trim() ? parse(anchor.trim()) : observed[0].time;
  if (!Number.isFinite(base)) throw new Error('Use an ISO reference time with seconds and Z or a numeric offset.');
  const at = slot => new Date(base + slot * step).toISOString();
  const winners = new Map();
  // Use the closest observation in each window. Break ties by original CSV record.
  for (const sample of observed) {
    const slot = Math.round((sample.time - base) / step);
    const drift = sample.time - base - slot * step;
    Object.assign(sample, { slot, drift });
    if (Math.abs(drift) > error) continue;
    const best = winners.get(slot);
    if (!best || Math.abs(drift) < Math.abs(best.drift) ||
        (Math.abs(drift) === Math.abs(best.drift) && sample.record < best.record)) {
      winners.set(slot, sample);
    }
  }

  const rows = [];
  let prior, duplicate = 0, off = 0, gaps = 0, longest = 0;
  for (const sample of observed) {
    const { time, record, slot, drift } = sample;
    let status;
    if (Math.abs(drift) > error) {
      status = 'Off cadence';
      off++;
    } else if (winners.get(slot) !== sample) {
      status = 'Duplicate slot';
      duplicate++;
    } else {
      status = 'Selected';
      if (prior !== undefined && slot > prior + 1) {
        const missing = slot - prior - 1;
        gaps += missing;
        longest = Math.max(longest, missing);
        if (report !== 'selected') rows.push(['Missing slots', at(prior + 1), at(slot - 1), missing, '—', '—']);
      }
      prior = slot;
    }
    const include = status === 'Selected' ? report === 'selected' : report === 'findings';
    if (report === 'all' || include) {
      rows.push([status, new Date(time).toISOString(), at(slot), 1, record, drift]);
    }
  }
  const columns = ['Finding','Observed time or missing start (UTC)','Expected time or missing end (UTC)','Count','CSV record','Offset (ms)'];
  return {
    summary: gaps + ' missing slots · ' + duplicate + (duplicate === 1 ? ' duplicate' : ' duplicates') + ' · ' + off + ' off cadence',
    plan: {
      facts: [['Selected readings', winners.size], ['Longest gap (slots)', longest], ['Outside tolerance', off]],
      gauge: ['Selected ' + winners.size + ' of ' + observed.length + ' readings', winners.size, observed.length],
      advice: winners.size < 2 ? 'Fewer than two slots qualify. Check the reference time and tolerance before interpreting gaps.'
        : 'Each slot keeps the closest reading within tolerance. Ties favor the earlier CSV record. Gaps count only between selected slots.'
    },
    note: 'Grid reference ' + at(0) + '. The grid extends both ways. Record 1 is the header. Positive offsets mean late readings.',
    columns, rows, artifact: { extension: 'csv', body: csv([columns, ...rows]), type: 'text/csv;charset=utf-8' }
  };
}

export const app={
  slug:'timestamp-gap-audit',title:'Timestamp Gap Audit',theme:'ink',layout:'wide',action:'Audit sampling cadence',
  description:'Check a sampling schedule and export the closest reading for each time slot.',
  fields:[
    {id:'source',label:'Sample timestamps CSV',kind:'area',rows:8,file:'.csv',help:'Include a Timestamp column with seconds and Z or a numeric offset.'},
    {id:'interval',label:'Expected interval (seconds)',initial:'60'},
    {id:'slack',label:'Allowed timing error (ms)',kind:'number',initial:'250'},
    {id:'anchor',label:'Grid reference (optional)',wide:true,help:'Defaults to the earliest reading. Example 2026-12-14T12:00:00Z.'},
    {id:'report',label:'Report',wide:true,initial:'findings',options:[['findings','Findings only'],['all','All readings and gaps'],['selected','Selected readings only']]}
  ],
  sample:{interval:'60',slack:'250',
    source:'Timestamp\n2026-12-14T12:00:00Z\n2026-12-14T12:01:00.120Z\n2026-12-14T12:01:00.200Z\n2026-12-14T12:02:02Z\n2026-12-14T12:04:00Z'},
  solve
};
