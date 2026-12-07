function identify(data) {
  const hex=Array.from(data,value=>value.toString(16).padStart(2,'0')).join('');
  const text=String.fromCharCode(...data);
  if (hex.startsWith('89504e470d0a1a0a')) return ['PNG',['png']];
  if (hex.startsWith('ffd8ff')) return ['JPEG',['jpg','jpeg','jpe']];
  if (text.startsWith('GIF87a')||text.startsWith('GIF89a')) return ['GIF',['gif']];
  if (text.startsWith('%PDF-')) return ['PDF',['pdf']];
  if (text.startsWith('RIFF')&&text.slice(8,12)==='WEBP') return ['WebP',['webp']];
  if (text.startsWith('RIFF')&&text.slice(8,12)==='WAVE') return ['WAV',['wav','wave']];
  if (/^504b(?:0304|0506|0708)/.test(hex)) return ['ZIP container',['zip','docx','xlsx','pptx','odt','epub','jar']];
  return ['Unrecognized',null];
}
export async function solve({files}) {
  if (!files.length||files.length>120) throw new Error('Choose 1 to 120 files.');
  let problems=0;
  const rows=[];
  for (const file of files) {
    const bytes=new Uint8Array(await file.slice(0,24).arrayBuffer());
    const [format,extensions]=identify(bytes);
    const ext=file.name.match(/\.([a-z0-9]+)$/i)?.[1]?.toLowerCase();
    const review=!extensions?'Unrecognized signature':extensions.includes(ext)?'Consistent signature':'Extension mismatch';
    if (review==='Extension mismatch') problems++;
    rows.push([file.name,format,review]);
  }
  return {summary:rows.length+' files · '+problems+(problems===1?' extension mismatch':' extension mismatches'),
    note:'The result describes known leading bytes. ZIP-based document subtypes require inspection by their own readers.',
    columns:['Name','Observed format','Review'],rows};
}

export const app = { ...{
  "slug": "file-format",
  "title": "File Format",
  "theme": "ink",
  "action": "Review file signatures",
  "description": "Check whether common file extensions match the recognizable signatures in selected files.",
  "fields": [
    {
      "id": "files",
      "label": "Files to check",
      "kind": "files",
      "wide": true
    }
  ],
  "sample": {
    "files": [
      [
        "sample.png",
        {
          "type": "image/png",
          "base64": "iVBORw0KGgoAAAANSUhEUgAAAKAAAABkCAIAAACO1KzYAAABCElEQVR4nO3RUQnAMBTAwGdjimZhtupqjvZbFaMQDk5AIHPdD2FzvIBfGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHGRxncJzBcQbHzfcuwgyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyOMzjO4DiD4wyO22ZWv4Mxma8dAAAAAElFTkSuQmCC"
        }
      ],
      [
        "mislabeled.jpg",
        {
          "base64": "JVBERi0xLjQK",
          "type": "application/pdf"
        }
      ]
    ]
  }
}, solve };
