const time = '(\\d{2,}):([0-5]\\d):([0-5]\\d),(\\d{3})';
const stamp = new RegExp('^' + time + '\\s*-->\\s*' + time + '(?:\\s+.*)?$');

function ms(groups) {
  return ((Number(groups[0]) * 60 + Number(groups[1])) * 60 + Number(groups[2])) * 1000 + Number(groups[3]);
}

export function solve({ input, minimum, maximum, gap = '0' }) {
  const minSeconds = Number(minimum);
  const maxSeconds = Number(maximum);
  const minGap = Number(gap);
  if (!Number.isInteger(minGap) || minGap<0 || minGap>60000) throw new Error('Use a whole minimum gap from 0 to 60,000 milliseconds.');
  if (!Number.isFinite(minSeconds) || !minimum || !maximum || minSeconds <= 0 || !Number.isFinite(maxSeconds) || minSeconds > maxSeconds) throw new Error('Enter positive minimum and maximum durations in order.');
  if (!input.trim()) throw new Error('Paste SRT text or open an SRT file.');
  const blocks = input.trim().replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/);
  const rows = [];
  const cues = [], review = [];
  let previous = -1;
  function report(item,kind,detail) {
    rows.push([item.label,kind,detail]);
    item.warning = [item.warning,kind+' · '+detail].filter(Boolean).join('\n');
  }
  blocks.forEach((block, index) => {
    const [first, timing, ...words] = block.split('\n');
    const label = /^\d+$/.test(first.trim()) ? first.trim() : 'Block ' + (index + 1);
    const item = {label,block:index,title:'Cue '+label,text:words.join('\n')||'(No text)',detail:timing||''};
    review.push(item);
    const match = timing?.trim().match(stamp);
    if (!match || !/^\d+$/.test(first.trim())) {
      report(item, 'Invalid SRT cue', 'Expected a number and HH:MM:SS,mmm timestamps.');
      return;
    }
    const start = ms(match.slice(1, 5));
    const end = ms(match.slice(5, 9));
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= end) {
      report(item, 'Invalid time range', 'End must come after start.');
      return;
    }
    const duration = (end - start) / 1000;
    if (duration < minSeconds || duration > maxSeconds) report(item, 'Duration outside range', duration.toFixed(3) + ' seconds');
    if (!words.join('').trim()) report(item, 'Empty caption', 'Add caption text.');
    if (start<previous) report(item,'Out of order','Start precedes the previous cue.');
    previous=start;
    cues.push({ label, start, end, item });
  });
  cues.sort((a, b) => a.start - b.start);
  let longest = null;
  for (const cue of cues) {
    if (longest && cue.start < longest.end) {
      report(cue.item,'Overlapping caption','Overlaps cue ' + longest.label + ' by ' + ((Math.min(cue.end, longest.end) - cue.start) / 1000).toFixed(3) + ' seconds.');
    } else if (longest && cue.start - longest.end < minGap) {
      report(cue.item,'Short gap',(cue.start-longest.end)+' ms after cue '+longest.label+' · need '+(minGap-cue.start+longest.end)+' ms more.');
    }
    if (!longest || cue.end > longest.end) longest = cue;
  }
  return {
    review,
    summary: rows.length + ' timing or format ' + (rows.length === 1 ? 'finding' : 'findings') + ' across ' + blocks.length + ' cue blocks.',
    columns: ['Cue', 'Finding', 'Detail'], rows
  };
}

export const app = {
  slug: 'caption-window', title: 'Caption Window', theme: 'berry', action: 'Check timing',
  description: 'Flag overlapping cues, unusual caption durations, and malformed timestamps in an SRT file.',
  fields: [
    { id: 'input', label: 'SRT captions', kind: 'area', file: '.srt,.txt', rows: 9 },
    { id: 'minimum', label: 'Minimum seconds', kind: 'number', initial: '1' },
    { id: 'maximum', label: 'Maximum seconds', kind: 'number', initial: '7' },
    { id:'gap',label:'Minimum gap (ms)',kind:'number',initial:'0',help:'Enter 0 to check overlaps only between cues.' }
  ],
  sample: { input: '1\n00:00:01,000 --> 00:00:03,000\nWelcome in.\n\n2\n00:00:02,500 --> 00:00:03,100\nTake your seat.', minimum: '1', maximum: '7', gap: '0' },
  solve
};
