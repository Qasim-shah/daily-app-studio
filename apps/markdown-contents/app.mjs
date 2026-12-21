function labelFor(heading) {
  return heading.replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]+>/g,'').replace(/[`*_~]/g,'').trim();
}
const escapeLabel = value => value.replace(/[\\\[\]<>]/g, '\\$&');

export function solve({ source, top, depth }) {
  if (!source.trim()) throw new Error('Paste a Markdown document or open a file.');
  const min=Number(top), max=Number(depth);
  if (!Number.isInteger(min) || !Number.isInteger(max) || min<1 || max>6 || min>max) {
    throw new Error('Choose ordered heading levels from 1 to 6.');
  }
  const newline=source.includes('\r\n')?'\r\n':'\n';
  const lines=source.split(/\r\n|\r|\n/);
  const anchorPattern=/(?:name|id)\s*=\s*["']([A-Za-z0-9_-]+)["']/g;
  const known=new Set([...source.matchAll(anchorPattern)].map(match=>match[1]));
  const entries=[];
  const revised=[];
  const closing=lines[0].trim()==='---'?lines.findIndex((line,index)=>index>0 && /^\s*(?:---|\.\.\.)\s*$/.test(line)):-1;
  const insert=closing>=0?closing+1:0;
  let fence;
  let comment=false;
  for (const [index,line] of lines.entries()) {
    if (!fence && index>=insert && (comment || line.trimStart().startsWith('<!--'))) {
      comment=!line.includes('-->');
      revised.push(line);
      continue;
    }
    const marker=line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (index>=insert && marker) {
      if (!fence) fence=marker[1];
      else if (marker[1][0]===fence[0] && marker[1].length>=fence.length && !marker[2].trim()) fence=undefined;
      revised.push(line);
      continue;
    }
    const match=!fence && index>=insert && line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/);
    if (match && match[1].length>=min && match[1].length<=max) {
      const text=labelFor(match[2].replace(/\s+#+\s*$/,''));
      if (text) {
        const stem='contents-'+(text.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'section');
        let anchor=stem, n=2;
        while (known.has(anchor)) anchor=stem+'-'+n++;
        known.add(anchor);
        entries.push({line:index+1,level:match[1].length,text,anchor});
        if (revised.at(-1)?.trim()) revised.push('');
        revised.push('<a name="'+anchor+'"></a>','');
      }
    }
    revised.push(line);
  }
  if (!entries.length) throw new Error('Add # headings in the chosen range.');
  if (entries.length>500) throw new Error('Use a document with up to 500 selected headings.');
  const tree=[];
  const toc=entries.map(({level,text,anchor})=>{
    while (tree.length && tree.at(-1)>=level) tree.pop();
    const indent='  '.repeat(tree.length);
    tree.push(level);
    return indent+'- ['+escapeLabel(text)+'](#'+anchor+')';
  });
  revised.splice(insert,0,'','**Contents**','',...toc,'');
  const body=revised.join(newline);
  return {
    summary:entries.length+(entries.length===1?' heading linked':' headings linked'),
    note:'The download uses custom HTML anchors for the selected # headings. Fenced code and front matter stay outside the contents list.',
    columns:['Source line','Level','Heading','Anchor'],rows:entries.map(({line,level,text,anchor})=>[line,level,text,anchor]),
    preview:toc.join('\n'),artifact:{extension:'md',body,type:'text/markdown;charset=utf-8'}
  };
}
export const app={
  slug:'markdown-contents',title:'Markdown Contents',theme:'earth',layout:'wide',action:'Build contents links',
  description:'Add a linked table of contents to Markdown and give repeated headings their own stable targets.',
  fields:[
    {id:'source',label:'Markdown document',kind:'area',rows:9,file:'.md,.txt'},
    {id:'top',label:'First heading level',kind:'number',initial:'2'},
    {id:'depth',label:'Last heading level',kind:'number',initial:'4'}
  ],
  sample:{source:'# Workshop guide\n\n## Setup\nBring your notes.\n\n### Cables\nLabel the input.\n\n## Setup\nBreakout room.\n\n~~~md\n## Example only\n~~~\n',top:'2',depth:'4'},solve
};
