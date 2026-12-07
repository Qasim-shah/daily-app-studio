export async function solve({files,expected}) {
  if (!files.length||files.length>40||files.reduce((sum,file)=>sum+file.size,0)>150*1024*1024) throw new Error('Choose up to 40 files totaling at most 150 MiB.');
  const known=new Map();
  for (const line of expected.split(/\r?\n/).filter(line=>line.trim())) {
    const match=line.match(/^([0-9a-f]{64}) [ *]([^/\\\r\n]+)$/i);
    if (!match||known.has(match[2])) throw new Error('Use a SHA-256 manifest with unique plain filenames.');
    known.set(match[2],match[1].toLowerCase());
  }
  const names=new Set();
  const rows=[],manifest=[];
  let matches=0;
  for (const file of files) {
    if (names.has(file.name)||/[/\\\r\n]/.test(file.name)) throw new Error('File names must be unique and omit path separators.');
    names.add(file.name);
    const bytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    const hex=Array.from(new Uint8Array(bytes),value=>value.toString(16).padStart(2,'0')).join('');
    const original=known.get(file.name);
    const status=original===hex?'Match':original?'Different checksum':known.size?'Extra file':'Hashed';
    if (status==='Match') matches++;
    rows.push([file.name,status,hex]);
    manifest.push(hex+'  '+file.name);
  }
  for (const [name,hash] of known) if (!names.has(name)) rows.push([name,'Missing file',hash]);
  return {summary:files.length+' files hashed · '+matches+(matches===1?' match':' matches'),columns:['Name','Status','SHA-256'],rows,
    artifact:{extension:'txt',body:manifest.join('\n')+'\n',type:'text/plain;charset=utf-8'}};
}

export const app = { ...{
  "slug": "hash-snapshot",
  "title": "Hash Snapshot",
  "theme": "ink",
  "action": "Compare checksums",
  "description": "Create a SHA-256 manifest and compare selected files against a previous copy.",
  "fields": [
    {
      "id": "files",
      "label": "Files to verify",
      "kind": "files",
      "wide": true
    },
    {
      "id": "expected",
      "label": "Expected manifest",
      "kind": "area",
      "file": ".txt",
      "help": ".sha256 manifests use two spaces between the hash and filename."
    }
  ],
  "sample": {
    "files": [
      [
        "hello.txt",
        "hello world"
      ],
      [
        "note.txt",
        "Studio notes"
      ]
    ],
    "expected": "b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9  hello.txt"
  }
}, solve };
