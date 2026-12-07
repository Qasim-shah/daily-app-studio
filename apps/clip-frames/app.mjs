import {csvRows} from './common.mjs';
function countFrame(time,fps) {
  const match=time?.trim().match(/^(\d{2}):([0-5]\d):([0-5]\d):(\d{2})$/);
  if (!match||Number(match[4])>=fps) throw new Error('Use HH:MM:SS:FF timecodes with a frame number below the frame rate.');
  return ((Number(match[1])*60+Number(match[2]))*60+Number(match[3]))*fps+Number(match[4]);
}
export function solve({input,fps}) {
  const rate=Number(fps);
  if (![24,25,30,50,60].includes(rate)) throw new Error('Choose a supported non-drop-frame rate.');
  let total=0;
  const rows=csvRows(input).map(([clip,from,to,...extra])=>{
    const start=countFrame(from,rate),end=countFrame(to,rate);
    if (!clip.trim()||extra.length||end<=start) throw new Error('Each clip needs a name and an exclusive end after its start.');
    const length=end-start;
    total+=length;
    return [clip,start,end,length,(length/rate).toFixed(3)];
  });
  return {summary:rows.length+' clips · '+total+' frames',note:'End positions are exclusive. The frame rate is applied to all clips.',
    columns:['Clip','Start frame','End frame','Length in frames','Seconds'],rows};
}

export const app = { ...{
  "slug": "clip-frames",
  "title": "Clip Frames",
  "theme": "berry",
  "action": "Calculate clip lengths",
  "description": "Translate non-drop-frame editing timecodes into exact frame counts for handoffs.",
  "fields": [
    {
      "id": "input",
      "label": "Clip rows",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One clip name, start, and exclusive end as HH:MM:SS:FF per line."
    },
    {
      "id": "fps",
      "label": "Frames per second",
      "initial": "25",
      "options": [
        [
          "24",
          "24"
        ],
        [
          "25",
          "25"
        ],
        [
          "30",
          "30"
        ],
        [
          "50",
          "50"
        ],
        [
          "60",
          "60"
        ]
      ]
    }
  ],
  "sample": {
    "input": "Opening,00:00:10:12,00:00:13:00\nDetail,00:01:03:24,00:01:04:01",
    "fps": "25"
  }
}, solve };
