import {bitmapBlob} from './common.mjs';
const rad=Math.PI/180;
function distance(a,b) {
  const y=Math.sin((b.lat-a.lat)*rad/2)**2;
  const x=Math.sin((b.lon-a.lon)*rad/2)**2*Math.cos(a.lat*rad)*Math.cos(b.lat*rad);
  return 6_371_000*2*Math.asin(Math.sqrt(Math.min(1,y+x)));
}
export async function solve({input}) {
  if (!input.trim()||/<!\s*(DOCTYPE|ENTITY)\b/i.test(input)) throw new Error('Use GPX XML without a custom document type.');
  const doc=new DOMParser().parseFromString(input,'application/xml');
  if (doc.querySelector('parsererror')||doc.documentElement.localName!=='gpx') throw new Error('Choose a valid GPX file.');
  const segments=[...doc.getElementsByTagNameNS('*','trkseg')];
  let meters=0,gain=0;
  const points=[];
  for (const segment of segments) {
    let prior=null;
    for (const node of [...segment.children].filter(child=>child.localName==='trkpt')) {
      const latitude=node.getAttribute('lat'),longitude=node.getAttribute('lon');
      const lat=Number(latitude),lon=Number(longitude);
      const height=[...node.children].find(child=>child.localName==='ele')?.textContent.trim();
      const val=height?Number(height):null;
      if (!latitude?.trim()||!longitude?.trim()||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180||val!==null&&!Number.isFinite(val)) throw new Error('Check the track for invalid coordinates or elevation.');
      const current={lat,lon,val};
      if (prior) {
        meters+=distance(prior,current);
        if (prior.val!==null&&val!==null) gain+=Math.max(0,val-prior.val);
      }
      points.push({...current,meters,connect: Boolean(prior)&&prior.val!==null});
      if (points.length>16000) throw new Error('Use tracks with up to 16,000 points.');
      prior=current;
    }
  }
  const available=points.filter(point=>point.val!==null);
  if (available.length<2||meters<=0) throw new Error('A track needs distance and at least two recorded elevations.');
  const low=Math.min(...available.map(point=>point.val)),high=Math.max(...available.map(point=>point.val));
  const canvas=document.createElement('canvas');canvas.width=760;canvas.height=360;
  const ctx=canvas.getContext('2d');const left=65,width=670,top=64,height=236;
  ctx.fillStyle='#f7f7ef';ctx.fillRect(0,0,760,360);
  ctx.fillStyle='#24372d';ctx.font='600 24px system-ui';ctx.fillText('Elevation profile',left,34);
  ctx.font='14px system-ui';
  for (let i=0;i<=4;i++) {
    const y=top+height*i/4;
    ctx.fillStyle='#b6c8be';ctx.fillRect(left,y,width,1);
    ctx.fillStyle='#24372d';ctx.fillText((high-(high-low)*i/4).toFixed(1)+' m',8,y+4,51);
  }
  ctx.beginPath();ctx.strokeStyle='#1f674f';ctx.lineWidth=3;
  for (const point of available) {
    const x=left+point.meters/meters*width;
    const y=high===low?top+height/2:top+(high-point.val)/(high-low)*height;
    if (point.connect) ctx.lineTo(x,y); else ctx.moveTo(x,y);
  }
  ctx.stroke();ctx.fillText('0 km',left,329);ctx.textAlign='right';ctx.fillText((meters/1000).toFixed(2)+' km',left+width,329);
  const blob=await bitmapBlob(canvas);
  return {summary:points.length+' points · '+(meters/1000).toFixed(2)+' km · '+Math.round(gain)+' m ascent',
    note:'Estimates use recorded points. Gaps between track segments are left disconnected.',
    columns:['Point','Distance (m)','Elevation (m)'],rows:points.map((point,index)=>[index+1,point.meters.toFixed(1),point.val??'']),
    image:{blob,alt:'Elevation profile of the supplied track'},artifact:{extension:'png',body:blob,type:blob.type}};
}

export const app = { ...{
  "slug": "route-profile",
  "title": "Route Profile",
  "theme": "green",
  "action": "Plot the elevation profile",
  "description": "Plot distance and elevation from a local GPX track and save the profile as an image.",
  "fields": [
    {
      "id": "input",
      "label": "GPX track",
      "kind": "area",
      "file": ".gpx,.xml,.txt"
    }
  ],
  "sample": {
    "input": "<gpx version=\"1.1\"><trk><trkseg><trkpt lat=\"0\" lon=\"0\"><ele>10</ele></trkpt><trkpt lat=\"0\" lon=\".001\"><ele>20</ele></trkpt><trkpt lat=\"0\" lon=\".002\"><ele>15</ele></trkpt><trkpt lat=\"0\" lon=\".003\"><ele>17</ele></trkpt></trkseg></trk></gpx>"
  }
}, solve };
