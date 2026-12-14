import { isObject,json } from './common.mjs';

function http(value,base) {
  if (typeof value!=='string' || !value.trim()) return null;
  try {
    const url=new URL(value,base);
    return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url:null;
  } catch {
    return null;
  }
}

export function solve({ manifest,page,location,target }) {
  const owner=http(page), origin=http(location);
  if (!owner || !origin) throw new Error('Enter absolute page and manifest URLs.');
  const spec=json(manifest,'The web app manifest');
  if (!isObject(spec)) throw new Error('The web app manifest needs a JSON object.');
  const required=target.split(',').map(value=>value.trim()).filter(Boolean);
  if (!required.length || required.length>12 || required.some(value=>!/^\d{2,4}$/.test(value) || Number(value)<16)) {
    throw new Error('List one to twelve target icon widths of at least 16 pixels.');
  }
  const rows=[];
  function check(member,value,issue) {
    rows.push([member,value,issue||'Declared']);
  }
  const name=[spec.name,spec.short_name].find(value=>typeof value==='string'&&value.trim());
  check('Name',name??'—',name?null:'Add a name or short_name');
  const launch=http(spec.start_url,origin);
  const validLaunch=launch?.origin===owner.origin;
  const used=validLaunch?launch:owner;
  check('Start URL',launch?.href??'—',validLaunch?null:'Add a valid start_url on the page origin');
  const fallbackScope=new URL('.',used);
  const scope=http(spec.scope,origin);
  const validScope=scope?.origin===used.origin&&used.pathname.startsWith(scope.pathname);
  check('Scope',(validScope?scope:fallbackScope).href,spec.scope===undefined?'Scope inferred from launch path':
    validScope?null:'Effective launch path is outside the declared scope');
  const modes=['fullscreen','standalone','minimal-ui','browser'];
  check('Display',typeof spec.display==='string'?spec.display:'—',modes.includes(spec.display)?null:'Review the display mode');
  let iconWidths=new Set(), flexible=false;
  if (!Array.isArray(spec.icons) || !spec.icons.length) check('Icons','—','Add declared icon entries');
  else {
    for (const [index,icon] of spec.icons.entries()) {
      if (index>=100) throw new Error('Use a manifest declaring up to 100 icons.');
      const source=isObject(icon)?http(icon.src,origin):null;
      if (!source) {
        check('Icon '+(index+1),'—','Icon source is missing or invalid');
        continue;
      }
      const sizes=typeof icon.sizes==='string'?icon.sizes.trim().split(/\s+/).filter(Boolean):[];
      const purpose=typeof icon.purpose==='string'?icon.purpose.trim().split(/\s+/):['any'];
      if (purpose.includes('any')||purpose.includes('maskable')) {
        for (const size of sizes) {
          const match=size.match(/^(\d+)x\1$/i);
          if (match) iconWidths.add(Number(match[1]));
        }
        if (sizes.includes('any')&&(icon.type==='image/svg+xml'||source.pathname.toLowerCase().endsWith('.svg'))) flexible=true;
      }
      check('Icon '+(index+1),source.href,sizes.length?null:'Icon sizes are undeclared');
    }
  }
  for (const size of new Set(required.map(Number))) {
    check('Square icon target',size+' × '+size,iconWidths.has(size)||flexible?null:'No matching size declaration');
  }
  const findings=rows.filter(row=>row[2]!=='Declared').length;
  return {
    summary:rows.length+' manifest checks · '+findings+' to review',
    note:'This checks the supplied manifest declarations and resolved URLs. Browser installation and icon files require a live check.',
    columns:['Item','Resolved or declared value','Finding'],
    rows
  };
}

export const app={
  slug:'install-manifest-check',title:'Install Manifest Check',theme:'plum',layout:'wide',action:'Review manifest settings',
  description:'Resolve a web app manifest’s launch path, navigation scope and icon declarations before deployment.',
  fields:[
    {id:'page',label:'Application page URL'},
    {id:'location',label:'Manifest file URL'},
    {id:'target',label:'Square icon targets (px)',initial:'192,512'},
    {id:'manifest',label:'Manifest JSON',kind:'area',rows:8,file:'.webmanifest,.json'}
  ],
  sample:{page:'https://example.com/work/app/',location:'https://example.com/work/app/manifest.webmanifest',target:'192,512',
    manifest:'{"name":"Field Desk","start_url":"./","scope":"../other/","display":"standalone","icons":[{"src":"icon192.png","sizes":"192x192","type":"image/png"}]}'},
  solve
};
