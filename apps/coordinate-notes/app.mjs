import {csvRows} from './common.mjs';
function degrees(raw,isLatitude) {
  const text=raw?.trim()||'',limit=isLatitude?90:180;
  let value;
  if (/^[+-]?\d+(?:\.\d+)?$/.test(text)) value=Number(text);
  else {
    const match=text.match(/^(\d{1,3})(?:[°\s]+)(\d{1,2})(?:[′'\s]+)(\d{1,2}(?:\.\d+)?)(?:[″"\s]*)([NSEW])$/i);
    if (!match) throw new Error('Use decimal degrees or a hemisphere-marked coordinate such as 42 30 0 N.');
    const direction=match[4].toUpperCase(),minute=Number(match[2]),seconds=Number(match[3]);
    if (minute>=60||seconds>=60||!((isLatitude?'NS':'EW').includes(direction))) throw new Error('Check minutes, seconds and hemisphere.');
    value=(Number(match[1])+minute/60+seconds/3600)*('SW'.includes(direction)?-1:1);
  }
  if (!Number.isFinite(value)||Math.abs(value)>limit) throw new Error('Latitude and longitude must stay within their standard bounds.');
  return value;
}
function angle(value,isLatitude) {
  const centiseconds=Math.round(Math.abs(value)*360000);
  const deg=Math.floor(centiseconds/360000),minute=Math.floor(centiseconds%360000/6000);
  const seconds=(centiseconds%6000)/100;
  return deg+'° '+minute+'′ '+seconds.toFixed(2)+'″ '+(isLatitude?(value<0?'S':'N'):(value<0?'W':'E'));
}
export function solve({input}) {
  const rows=csvRows(input).map(([label,lat,long,...extra])=>{
    if (!label.trim()||extra.length) throw new Error('Use a location label with two coordinates.');
    const a=degrees(lat,true),b=degrees(long,false);
    return [label,Number(a.toFixed(8)),Number(b.toFixed(8)),angle(a,true),angle(b,false)];
  });
  return {summary:rows.length+' locations formatted',note:'This changes coordinate notation. Use the same geographic datum for input and output.',
    columns:['Location','Latitude decimal','Longitude decimal','Latitude DMS','Longitude DMS'],rows};
}

export const app = { ...{
  "slug": "coordinate-notes",
  "title": "Coordinate Notes",
  "theme": "earth",
  "action": "Convert coordinates",
  "description": "Convert labeled coordinates between signed decimal degrees and degrees, minutes, and seconds.",
  "fields": [
    {
      "id": "input",
      "label": "Coordinate rows",
      "kind": "area",
      "file": ".csv,.txt",
      "help": "One label, latitude, and longitude per line. Use decimals or DMS such as 42 30 0 N."
    }
  ],
  "sample": {
    "input": "Depot,42.5,-83.25\nTrail,33 15 0 S,151 0 0 E"
  }
}, solve };
