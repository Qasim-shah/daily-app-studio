const frameRate = 75;
const pad = value => String(value).padStart(2, '0');

function cueTime(frame) {
  const seconds = Math.floor(frame / frameRate);
  return [Math.floor(seconds / 60), seconds % 60, frame % frameRate].map(pad).join(':');
}

function validText(value) {
  return value.length <= 150 && !/["\p{Cc}]/u.test(value);
}

export function solve({ wav, album, artist, labels }) {
  wav = wav.trim();
  album = album.trim();
  artist = artist.trim();
  if (!/^[^/\\]+\.wav$/i.test(wav) || !validText(wav)) throw new Error('Enter a WAV filename without a directory or quotation marks.');
  if (!validText(album) || !validText(artist)) throw new Error('Use up to 150 characters without quotation marks in album and artist names.');

  const lines = labels.trim().split(/\r\n|\r|\n/).filter(Boolean);
  if (!labels.trim() || lines.length > 99) throw new Error('Supply 1 to 99 Audacity tab-separated labels.');
  const rows = [];
  const tracks = [];
  let last = -1;
  let rounded = 0;
  for (let i = 0; i < lines.length; i++) {
    const [start, end, title, ...extra] = lines[i].split('\t');
    const line = i + 1;
    const numeric = /^(?:\d+)(?:\.\d{1,9})?$/;
    if (extra.length || !numeric.test(start) || !numeric.test(end ?? '') || Number(start) > Number(end) ||
        !title?.trim() || !validText(title.trim())) {
      throw new Error('Line ' + line + ' needs a start, end, and title separated by tabs.');
    }
    const seconds = Number(start);
    if (seconds >= 6000) throw new Error('Line ' + line + ' exceeds the 99-minute CUE time range.');
    const frame = Math.round(seconds * frameRate);
    if (frame >= 6000 * frameRate) throw new Error('Line ' + line + ' rounds beyond the CUE time range.');
    if (!i && seconds !== 0) throw new Error('Start the first track at 0 seconds for a continuous WAV.');
    if (frame <= last) throw new Error('Line ' + line + ' must start after the previous track at CD-frame precision.');
    last = frame;
    const cue = cueTime(frame);
    const delta = (frame / frameRate - seconds) * 1000;
    if (Math.abs(delta) > .0001) rounded++;
    rows.push([pad(line), title.trim(), start, cue, delta.toFixed(2)]);
    tracks.push('  TRACK ' + pad(line) + ' AUDIO\r\n    TITLE "' + title.trim() + '"\r\n    INDEX 01 ' + cue);
  }
  const header = [
    ...(artist ? ['PERFORMER "' + artist + '"'] : []),
    ...(album ? ['TITLE "' + album + '"'] : []),
    'FILE "' + wav + '" WAVE'
  ];
  return {
    summary: tracks.length + (tracks.length === 1 ? ' track · ' : ' tracks · ') + rounded + (rounded === 1 ? ' start' : ' starts') + ' rounded to CD frames',
    note: 'Track starts use the label start column and round to the nearest 1/75 second. Keep the UTF-8 CUE file beside the named WAV.',
    columns: ['Track', 'Title', 'Label start (s)', 'CUE index', 'Rounding (ms)'],
    rows,
    artifact: { extension: 'cue', body: [...header, ...tracks].join('\r\n') + '\r\n', type: 'text/plain;charset=utf-8' }
  };
}

export const app = {
  slug: 'cue-sheet-export', title: 'Cue Sheet Export', theme: 'earth', layout: 'wide', action: 'Build CUE sheet',
  description: 'Convert Audacity track labels to a CUE sheet for a single continuous WAV recording.',
  fields: [
    { id: 'wav', label: 'WAV filename', help: 'Include the .wav extension.' },
    { id: 'album', label: 'Album (optional)' },
    { id: 'artist', label: 'Performer (optional)' },
    { id: 'labels', label: 'Audacity labels', kind: 'area', wide: true, rows: 6, file: '.txt,.tsv',
      help: 'Paste exported tab-separated labels. The first track begins at zero.' }
  ],
  sample: { wav: 'Session.wav', album: 'Evening session', artist: 'Workshop ensemble',
    labels: '0.000000\t0.000000\tArrival\n41.640000\t73.200000\tStudy in A\n114.650000\t114.650000\tClosing' },
  solve
};
