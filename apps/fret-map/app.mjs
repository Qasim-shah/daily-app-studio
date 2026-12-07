const chromatic=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const nat={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const mod=value=>(value%12+12)%12;
function pitch(text,withOctave) {
  const match=text.match(withOctave?/^([A-G])([#b]?)(-?[0-9])$/:/^([A-G])([#b]?)$/);
  if (!match) throw new Error('Use note names such as E2, Bb3 or F#.');
  const index=nat[match[1]]+(match[2]==='#'?1:match[2]==='b'?-1:0);
  return withOctave?(Number(match[3])+1)*12+index:mod(index);
}
export function solve({tuning,notes,frets}) {
  const strings=tuning.trim().split(/\s+/),wanted=new Set(notes.trim().split(/\s+/).map(value=>pitch(value,false)));
  const count=Number(frets);
  if (!strings.length||strings.length>12||!frets.trim()||!Number.isInteger(count)||count<0||count>36) throw new Error('Use up to 12 strings and frets 0 through 36.');
  const rows=[];
  strings.forEach((open,index)=>{
    const base=pitch(open,true);
    for (let fret=0;fret<=count;fret++) {
      const value=base+fret;
      if (wanted.has(mod(value))) rows.push([index+1,open,fret,chromatic[mod(value)]+(Math.floor(value/12)-1)]);
    }
  });
  return {summary:rows.length+' note positions · '+strings.length+' strings',note:'Strings follow the tuning order you entered. Fret zero is the open string.',
    columns:['String','Open pitch','Fret','Sounding pitch'],rows};
}

export const app = { ...{
  "slug": "fret-map",
  "title": "Fret Map",
  "theme": "earth",
  "action": "Map note positions",
  "description": "Find a set of note names on a stringed instrument’s custom tuning.",
  "fields": [
    {
      "id": "tuning",
      "label": "Open string notes",
      "help": "Separate pitch names such as E2 A2 D3 G3 B3 E4 with spaces."
    },
    {
      "id": "notes",
      "label": "Notes to find",
      "initial": "G",
      "help": "Separate note names without octaves, such as C E G."
    },
    {
      "id": "frets",
      "label": "Highest fret",
      "kind": "number",
      "initial": "12"
    }
  ],
  "sample": {
    "tuning": "E2 A2 D3 G3 B3 E4",
    "notes": "G",
    "frets": "5"
  }
}, solve };
