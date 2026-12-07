const labels={'utf-8':'UTF-8','windows-1252':'Windows-1252','utf-16le':'UTF-16 LE','utf-16be':'UTF-16 BE'};
function inferred(bytes) {
  if (bytes[0]===0xff&&bytes[1]===0xfe) return 'utf-16le';
  if (bytes[0]===0xfe&&bytes[1]===0xff) return 'utf-16be';
  return 'utf-8';
}
export async function solve({files,encoding,bom}) {
  if (files.length!==1||files[0].size<1||files[0].size>4*1024*1024) throw new Error('Choose one nonempty text file up to 4 MiB.');
  const bytes=new Uint8Array(await files[0].arrayBuffer());
  const source=encoding==='auto'?inferred(bytes):encoding;
  if (!Object.hasOwn(labels,source)) throw new Error('Choose a supported text encoding.');
  let text;
  try {text=new TextDecoder(source,{fatal:true}).decode(bytes);}
  catch {throw new Error('The bytes do not match this encoding. Choose the encoding used to save the file.');}
  if (text.includes('\0')) throw new Error('This file contains NUL characters. Check the source encoding.');
  const body=(bom==='yes'?'\ufeff':'')+text;
  return {summary:text.length+' code units · '+labels[source],columns:['File','Decoded as','UTF-8 output bytes'],
    rows:[[files[0].name,labels[source],new TextEncoder().encode(body).length]],preview:text,
    artifact:{extension:'txt',body,type:'text/plain;charset=utf-8'}};
}

export const app = { ...{
  "slug": "encoding-desk",
  "title": "Encoding Desk",
  "theme": "berry",
  "action": "Decode and convert",
  "description": "Convert UTF-8, Windows-1252 or UTF-16 text files into a downloadable UTF-8 copy.",
  "fields": [
    {
      "id": "files",
      "label": "Text file",
      "kind": "files",
      "wide": true
    },
    {
      "id": "encoding",
      "label": "Source encoding",
      "initial": "auto",
      "options": [
        [
          "auto",
          "Use BOM or UTF-8"
        ],
        [
          "windows-1252",
          "Windows-1252"
        ],
        [
          "utf-8",
          "UTF-8"
        ],
        [
          "utf-16le",
          "UTF-16 LE"
        ],
        [
          "utf-16be",
          "UTF-16 BE"
        ]
      ]
    },
    {
      "id": "bom",
      "label": "Output UTF-8 BOM",
      "initial": "no",
      "options": [
        [
          "no",
          "Omit BOM"
        ],
        [
          "yes",
          "Include BOM"
        ]
      ]
    }
  ],
  "sample": {
    "files": [
      [
        "excerpt.txt",
        {
          "type": "text/plain",
          "base64": "Q2Fm6Qo="
        }
      ]
    ],
    "encoding": "windows-1252",
    "bom": "no"
  }
}, solve };
