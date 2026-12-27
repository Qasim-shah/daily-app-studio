const pitches = { C:0,D:2,E:4,F:5,G:7,A:9,B:11 };
const sharp = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const flat = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const chord = /^([A-G])([#b♯♭]?)(.*)$/;
const modifiers = /^(?:(?:maj|min|dim|aug|sus|add|omit|no|alt|dom)|[mM0-9b#♭♯ø°Δ()+-]|\/\d)+$/;

function note(name, accidental, amount, names) {
  const offset = accidental === '#' || accidental === '♯' ? 1 : accidental ? -1 : 0;
  return names[(pitches[name] + offset + amount + 36) % 12];
}

export function solve({ source, semitones, spelling }) {
  const amount = Number(semitones);
  if (!semitones.trim() || !Number.isInteger(amount) || amount < -24 || amount > 24) {
    throw new Error('Choose a whole transposition from −24 to +24 semitones.');
  }
  if (!source.trim()) throw new Error('Paste a ChordPro lead sheet or open a file.');
  const names = spelling === 'flat' ? flat : sharp;
  const mappings = new Map();
  let changes = 0;
  let keys = 0;
  function transpose(value) {
    const root = value.match(chord);
    if (!root || value.length > 40) return null;
    const [,name,accidental,quality] = root;
    const bass = quality.match(/\/([A-G])([#b♯♭]?)$/);
    const suffix = bass ? quality.slice(0,bass.index) : quality;
    if (suffix && !modifiers.test(suffix)) return null;
    return note(name,accidental,amount,names) + suffix +
      (bass ? '/' + note(bass[1],bass[2],amount,names) : '');
  }
  const body = source.split(/\r\n|\r|\n/).map(line => {
    if (/^\s*#/.test(line)) return line;
    if (/^\s*\{/.test(line)) {
      return line.replace(/^(\s*\{\s*(?:key|k)\s*:\s*)([A-G][#b♯♭]?m?)(\s*\}\s*)$/i,
        (original,before,content,after) => {
          const conversion = transpose(content);
          if (!conversion) return original;
          keys++;
          return before + conversion + after;
        });
    }
    return line.replace(/\[([^\]\r\n]+)\]/g,(original,token) => {
      const conversion = transpose(token);
      if (!conversion) return original;
      const row=mappings.get(token) || [token, conversion, 0];
      row[2]++;
      mappings.set(token,row);
      changes++;
      return '[' + conversion + ']';
    });
  }).join('\n');
  if (!changes) throw new Error('Add chords in ChordPro brackets, such as [Am] or [G/B].');
  return {
    summary: changes + (changes === 1 ? ' chord processed · ' : ' chords processed · ') + keys + (keys === 1 ? ' key tag' : ' key tags'),
    columns:['Original','Transposed','Occurrences'],rows:[...mappings.values()],
    preview:body,
    artifact:{extension:'cho',body,type:'text/plain;charset=utf-8'}
  };
}

export const app = {
  slug:'chord-sheet-transpose',title:'Chord Sheet Transpose',theme:'earth',layout:'wide',action:'Transpose chords',
  description:'Change the key of an inline ChordPro lead sheet, including slash chord bass notes.',
  fields:[
    {id:'source',label:'ChordPro sheet',kind:'area',rows:8,file:'.cho,.chordpro,.txt'},
    {id:'semitones',label:'Semitones up or down',kind:'number',initial:'2'},
    {id:'spelling',label:'Accidental spelling',initial:'sharp',options:[['sharp','Prefer sharps'],['flat','Prefer flats']]}
  ],
  sample:{source:'{title: Morning workshop}\n{key: C}\n[C]Start slow, [G/B]hear the room.\n[Am7]Leave a space, [F]let it bloom.',
    semitones:'2',spelling:'sharp'},solve
};
