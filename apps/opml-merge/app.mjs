import { escapeHtml } from './common.mjs';

function urlFor(value) {
  try {
    const result = new URL(value);
    if (!['http:','https:'].includes(result.protocol) || result.username || result.password) return null;
    result.hash='';
    return result.href;
  } catch {
    return null;
  }
}

function makeTree() {
  return {folders:new Map(),feeds:[]};
}

export async function solve({ files }) {
  if (files.length<2 || files.length>15 || files.some(file=>file.size>1024*1024)) {
    throw new Error('Choose 2 to 15 OPML files of up to 1 MiB each.');
  }
  const tree=makeTree(), unique=new Set(), rows=[];
  let duplicates=0, invalid=0;
  for (const file of files) {
    const xml=await file.text();
    if (/<!\s*(?:doctype|entity)\b/i.test(xml)) throw new Error(file.name + ' contains a document type declaration.');
    const doc=new DOMParser().parseFromString(xml,'application/xml');
    const root=doc.documentElement;
    const body=root.localName==='opml' ? [...root.children].find(child=>child.localName==='body') : null;
    if (!body || doc.getElementsByTagName('parsererror').length) throw new Error('Could not read the OPML body in '+file.name+'.');
    let outlines=0;
    function visit(parent,path,out) {
      if (path.length>18) throw new Error('Use OPML with up to 18 folder levels.');
      for (const node of parent.children) {
        if (node.localName!=='outline') continue;
        if (++outlines>5000) throw new Error(file.name+' contains more than 5,000 outline entries.');
        const label=(node.getAttribute('text')||node.getAttribute('title')||'').trim();
        const source=node.getAttribute('xmlUrl') ?? node.getAttribute('xmlurl');
        if (source===null && [...node.children].some(child=>child.localName==='outline')) {
          const name=label||'Untitled folder';
          if (!out.folders.has(name)) out.folders.set(name,makeTree());
          visit(node,[...path,name],out.folders.get(name));
          continue;
        }
        const url=source===null?null:urlFor(source);
        if (!url) {
          invalid++;
          rows.push([file.name,path.join(' / '),label||'(Untitled)',source??'','Skipped unsupported subscription']);
        } else if (unique.has(url)) {
          duplicates++;
          rows.push([file.name,path.join(' / '),label||url,url,'Duplicate']);
        } else {
          unique.add(url);
          const title=label||url;
          const home=urlFor(node.getAttribute('htmlUrl')||'');
          out.feeds.push({title,url,home});
          rows.push([file.name,path.join(' / '),title,url,'Imported']);
        }
      }
    }
    visit(body,[],tree);
    if (rows.length>8000) throw new Error('Use a combined list with up to 8,000 subscriptions or notes.');
  }
  if (!unique.size) throw new Error('No valid HTTP or HTTPS subscription URLs were found.');
  function render(node) {
    const feeds=node.feeds.map(({title,url,home})=>'<outline type="rss" text="'+escapeHtml(title)+'" title="'+
      escapeHtml(title)+'" xmlUrl="'+escapeHtml(url)+'"'+(home?' htmlUrl="'+escapeHtml(home)+'"':'')+'/>');
    const folders=[];
    for (const [label,group] of node.folders) {
      const content=render(group);
      if (content) folders.push('<outline text="'+escapeHtml(label)+'">'+content+'</outline>');
    }
    return [...feeds,...folders].join('\n');
  }
  const xml='<?xml version="1.0" encoding="utf-8"?>\n<opml version="2.0"><head><title>Merged subscriptions</title></head><body>\n'+
    render(tree)+'\n</body></opml>\n';
  return {
    summary:unique.size+(unique.size===1?' feed · ':' feeds · ')+duplicates+(duplicates===1?' duplicate · ':' duplicates · ')+invalid+' skipped',
    note:'The first occurrence of each subscription URL supplies its title and folder. Feed links stay local to the check.',
    columns:['Source file','Folder','Feed title','Feed URL','Finding'],
    rows,
    artifact:{extension:'opml',body:xml,type:'text/x-opml;charset=utf-8'}
  };
}

export const app={
  slug:'opml-merge',title:'OPML Merge',theme:'ink',layout:'wide',action:'Merge subscriptions',
  description:'Combine RSS reader exports into a single OPML subscription list and review duplicate feeds.',
  fields:[{id:'files',label:'OPML exports',kind:'files',types:'.opml,.xml',wide:true}],
  sample:{files:[
    ['work.opml','<opml version="2.0"><head/><body><outline text="Research"><outline text="Product notes" xmlUrl="https://example.com/products.xml"/></outline></body></opml>'],
    ['home.opml','<opml version="2.0"><head/><body><outline text="Reading"><outline text="Products" xmlUrl="https://example.com/products.xml#source"/><outline text="Workshops" xmlUrl="https://example.com/workshops.xml"/></outline></body></opml>']
  ]},solve
};
