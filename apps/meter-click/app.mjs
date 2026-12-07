export function solve({bpm,meter,accent}) {
  const tempo=Number(bpm),beats=Number(meter);
  if (!Number.isInteger(tempo)||tempo<30||tempo>260||!Number.isInteger(beats)||beats<2||beats>16) throw new Error('Use 30 to 260 BPM and 2 to 16 beats per bar.');
  const accents=accent.trim()?accent.split(',').map(n=>Number(n.trim())):[];
  if (accents.some(value=>!Number.isInteger(value)||value<1||value>beats)) throw new Error('List accents within the bar.');
  const rows=Array.from({length:beats},(_,index)=>[index+1,accents.includes(index+1)?'Accent':'Click']);
  return {summary:tempo+' BPM · '+beats+' beats per bar',note:'Start the click using the playback control.',
    columns:['Beat','Sound'],rows,metro:{bpm:tempo,beats,accents}};
}

export const app = { ...{
  "slug": "meter-click",
  "title": "Meter Click",
  "theme": "blue",
  "action": "Set click track",
  "description": "Play a metronome with a custom beats-per-bar count and accents for practice.",
  "fields": [
    {
      "id": "bpm",
      "label": "Beats per minute",
      "kind": "number",
      "initial": "100"
    },
    {
      "id": "meter",
      "label": "Beats per bar",
      "kind": "number",
      "initial": "4"
    },
    {
      "id": "accent",
      "label": "Accent beats",
      "initial": "1",
      "help": "Comma-separated beat numbers. Leave blank for even clicks."
    }
  ],
  "sample": {
    "bpm": "120",
    "meter": "5",
    "accent": "1,4"
  }
}, solve };
