const rate = 48000;

export function signal(seconds, frequency, order) {
  const soundFrames = Math.round(rate * seconds);
  const spacing = rate / 4;
  const fade = Math.round(rate * .025);
  const segments = order === 'right' ? ['Right','Left','Both'] : ['Left','Right','Both'];
  const totalFrames = segments.length * soundFrames + (segments.length - 1) * spacing;
  const buffer = new ArrayBuffer(44 + totalFrames * 4);
  const view = new DataView(buffer);
  const tag = (position, text) => {
    for (let index = 0; index < text.length; index++) view.setUint8(position + index, text.charCodeAt(index));
  };
  tag(0,'RIFF');
  view.setUint32(4,buffer.byteLength - 8,true);
  tag(8,'WAVE');
  tag(12,'fmt ');
  view.setUint32(16,16,true);
  view.setUint16(20,1,true);
  view.setUint16(22,2,true);
  view.setUint32(24,rate,true);
  view.setUint32(28,rate * 4,true);
  view.setUint16(32,4,true);
  view.setUint16(34,16,true);
  tag(36,'data');
  view.setUint32(40,totalFrames * 4,true);

  let offset = 0;
  const rows = segments.map(channel => {
    const left = channel !== 'Right', right = channel !== 'Left';
    for (let index = 0; index < soundFrames; index++) {
      const ramp = Math.min(index / fade, (soundFrames - index - 1) / fade, 1);
      const swing = Math.sin(index * frequency * 2 * Math.PI / rate);
      const value = Math.round(5200 * Math.sin(ramp * Math.PI / 2) ** 2 * swing);
      const position = 44 + (offset + index) * 4;
      if (left) view.setInt16(position,value,true);
      if (right) view.setInt16(position + 2,value,true);
    }
    const row = [channel, (offset / rate).toFixed(2), ((offset + soundFrames) / rate).toFixed(2)];
    offset += soundFrames + spacing;
    return row;
  });
  return { buffer, rows, duration: totalFrames / rate };
}

export function solve({ seconds, frequency, order }) {
  if (!seconds.trim() || !Number.isFinite(+seconds) || +seconds < .25 || +seconds > 5) {
    throw new Error('Choose a tone length from 0.25 to 5 seconds.');
  }
  if (!frequency.trim() || !Number.isInteger(+frequency) || +frequency < 100 || +frequency > 2000) {
    throw new Error('Choose a whole frequency from 100 to 2,000 Hz.');
  }
  const result = signal(+seconds, +frequency, order);
  const wav = new Blob([result.buffer], { type: 'audio/wav' });
  return {
    summary: result.duration.toFixed(2) + ' s stereo test · ' + Number(frequency) + ' Hz',
    note: 'Play the file and use the timeline to identify which channel should carry each tone.',
    columns: ['Active channel','Start (s)','End (s)'],
    rows: result.rows,
    audio: { blob: wav, label: 'Stereo channel test' },
    artifact: { extension: 'wav', body: wav, type: wav.type }
  };
}

export const app = {
  slug: 'stereo-path-check', title: 'Stereo Path Check', theme: 'earth', layout: 'wide', action: 'Generate test audio',
  description: 'Create a stereo WAV with isolated left and right tones to check channel routing in an editor or playback device.',
  fields: [
    { id: 'frequency', label: 'Tone frequency (Hz)', kind: 'number', initial: '440' },
    { id: 'seconds', label: 'Seconds per tone', initial: '1' },
    { id: 'order', label: 'First output channel', initial: 'left', options: [['left','Left'],['right','Right']] }
  ],
  sample: { frequency: '440', seconds: '1', order: 'left' },
  solve
};
