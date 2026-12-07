import {escapeHtml} from './common.mjs';
export function solve(input) {
  const {name,role,company,email,site}=Object.fromEntries(Object.entries(input).map(([key,value])=>[key,value.trim()]));
  if (!name||[name,role,company,email,site].some(text=>text.length>400||/[\r\n]/.test(text))) throw new Error('Enter a name and short, single-line details.');
  if (email&&!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email)) throw new Error('Enter a valid email address or leave it blank.');
  let url=null;
  if (site) {
    try {url=new URL(site);} catch {throw new Error('Use a complete web address.');}
    if (!['http:','https:'].includes(url.protocol)||url.username||url.password) throw new Error('Use an HTTP or HTTPS website address.');
  }
  const labels=[role,company].filter(Boolean).map(escapeHtml).join(' · ');
  const links=[];
  if (email) links.push('<a href="mailto:'+escapeHtml(email)+'">'+escapeHtml(email)+'</a>');
  if (url) links.push('<a href="'+escapeHtml(url.href)+'">'+escapeHtml(url.href)+'</a>');
  const body='<div style="font:14px/1.5 Arial,sans-serif;color:#233431"><strong>'+escapeHtml(name)+'</strong>'+
    (labels?'<br>'+labels:'')+(links.length?'<br>'+links.join(' · '):'')+'</div>';
  const rows=[['Name',name],['Role',role],['Organization',company],['Email',email],['Website',url?.href||'']].filter(row=>row[1]);
  return {summary:'Signature ready · '+links.length+' contact links',columns:['Field','Content'],rows,
    artifact:{extension:'html',body,type:'text/html;charset=utf-8'}};
}

export const app = { ...{
  "slug": "signature-block",
  "title": "Signature Block",
  "theme": "plum",
  "action": "Build signature file",
  "description": "Create a small HTML email signature from your name, role, and contact details.",
  "fields": [
    {
      "id": "name",
      "label": "Display name"
    },
    {
      "id": "role",
      "label": "Role"
    },
    {
      "id": "company",
      "label": "Organization"
    },
    {
      "id": "email",
      "label": "Email"
    },
    {
      "id": "site",
      "label": "Website"
    }
  ],
  "sample": {
    "name": "Mina Chen",
    "role": "Studio coordinator",
    "company": "Coast & Field",
    "email": "mina@example.test",
    "site": "https://example.test/studio"
  }
}, solve };
