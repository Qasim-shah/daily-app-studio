import { columnIndex, table } from './common.mjs';

const ticksPerQuarter = 480;
const denominators = [1,2,4,8,16,32];

function vlq(value) {
  const bytes = [value & 0x7f];
  for (value >>>= 7; value; value >>>= 7) bytes.unshift(0x80 | (value & 0x7f));
  return bytes;
}

export function solve({ map, endBar }) {
  const dataset = table(map, 'The tempo CSV');
  const cols = ['Bar','BPM','Beats','Unit'].map(name => columnIndex(dataset.columns, name));
  if (!dataset.rows.length || dataset.rows.length > 150) throw new Error('Enter 1 to 150 bar changes.');
  const end = Number(endBar);
  if (!Number.isInteger(end) || end < 2 || end > 5000) throw new Error('Choose an end bar from 2 to 5,000.');
  const track = [];
  let last = 1, barTicks = 0, tempo = 0, elapsed = 0;
  const rows = dataset.rows.map((row, index) => {
    const [bar, bpm, beats, unit] = cols.map(column => Number(row[column]));
    if (!Number.isInteger(bar) || (index === 0 ? bar !== 1 : bar <= last) || bar >= end ||
        !Number.isFinite(bpm) || bpm < 20 || bpm > 400 ||
        !Number.isInteger(beats) || beats < 1 || beats > 32 || !denominators.includes(unit)) {
      throw new Error('Check tempo and meter on record ' + (index + 2) + '. Begin at bar 1, then enter increasing bars before the end.');
    }
    const delta = (bar - last) * barTicks;
    elapsed += delta * tempo / (ticksPerQuarter * 1_000_000);
    tempo = Math.round(60_000_000 / bpm);
    track.push(...vlq(delta), 0xff, 0x51, 3, (tempo >>> 16) & 0xff, (tempo >>> 8) & 0xff, tempo & 0xff);
    track.push(0, 0xff, 0x58, 4, beats, Math.log2(unit), 24, 8);
    last = bar;
    barTicks = beats * ticksPerQuarter * 4 / unit;
    return [bar, bpm, beats + '/' + unit, elapsed.toFixed(3) + ' s'];
  });
  const rest = (end - last) * barTicks;
  elapsed += rest * tempo / (ticksPerQuarter * 1_000_000);
  track.push(...vlq(rest), 0xff, 0x2f, 0);
  const header = new Uint8Array(22);
  header.set([0x4d,0x54,0x68,0x64, 0,0,0,6, 0,0, 0,1, 1,224, 0x4d,0x54,0x72,0x6b]);
  new DataView(header.buffer).setUint32(18,track.length);
  return {
    summary: dataset.rows.length + (dataset.rows.length === 1 ? ' tempo segment · ' : ' tempo segments · ') +
      elapsed.toFixed(3) + ' s to bar ' + end,
    note: 'The MIDI file contains tempo and meter events. Use your editor’s tempo map import option.',
    columns: ['Starting bar','Quarter notes per minute','Meter','Elapsed time'],
    rows,
    artifact: { extension: 'mid', type: 'audio/midi', body: new Blob([header, new Uint8Array(track)], { type: 'audio/midi' }) }
  };
}

export const app = {
  slug: 'tempo-map-export', title: 'Tempo Map Export', theme: 'blue', layout: 'wide', action: 'Export MIDI timing',
  description: 'Turn bar-by-bar tempo and meter changes into a Standard MIDI timing track for project handoff.',
  fields: [
    { id: 'map', label: 'Tempo changes CSV', kind: 'area', rows: 6, file: '.csv',
      help: 'Include Bar, BPM, Beats and Unit. BPM is always quarter notes per minute. Example meter 6/8 uses 6 beats and unit 8.' },
    { id: 'endBar', label: 'End at the start of bar', kind: 'number',
      help: 'The MIDI timing track runs through the bar before this one.' }
  ],
  sample: { map: 'Bar,BPM,Beats,Unit\n1,120,4,4\n5,90,3,4\n9,150,6,8', endBar: '13' },
  solve
};
