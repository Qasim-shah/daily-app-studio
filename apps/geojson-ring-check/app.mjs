import { csv,json } from './common.mjs';

const validPoint=point=>Array.isArray(point) && (point.length===2||point.length===3) &&
  point.every(Number.isFinite) && Math.abs(point[0])<=180 && Math.abs(point[1])<=90;
const equal=(a,b)=>a.length===b.length && a.every((value,index)=>value===b[index]);

export function ringFindings(ring,exterior) {
  if (!Array.isArray(ring) || ring.length<4 || !ring.every(validPoint)) return ['Invalid coordinate or fewer than four positions'];
  const findings=[];
  if (!equal(ring[0],ring.at(-1))) findings.push('Ring is open');
  let repeated=false,antimeridian=false,area=0;
  const [ox,oy]=ring[0];
  for (let i=0;i<ring.length;i++) {
    const next=ring[(i+1)%ring.length];
    const here=ring[i];
    if (i+1<ring.length && equal(here,next)) repeated=true;
    if (Math.abs(here[0]-next[0])>180) antimeridian=true;
    area+=(here[0]-ox)*(next[1]-oy)-(next[0]-ox)*(here[1]-oy);
  }
  if (repeated) findings.push('Adjacent positions repeat');
  if (antimeridian) findings.push('Crosses the antimeridian');
  else if (!area) findings.push('Zero signed area');
  else if (exterior !== (area>0)) findings.push(exterior?'Exterior winds clockwise':'Hole winds counterclockwise');
  return findings;
}

export function solve({ source }) {
  const data=json(source,'The GeoJSON');
  const rows=[];
  const queue=[[data,'Root',0]];
  let bad=0;
  let count=0;
  for (let position=0;position<queue.length;position++) {
    const [node,label,depth]=queue[position];
    if (!node || typeof node!=='object' || depth>32 || queue.length>8000) throw new Error('Check the GeoJSON structure and collection size.');
    if (node.type==='Feature') {
      if (node.geometry!==null) queue.push([node.geometry,label,depth+1]);
      continue;
    }
    if (node.type==='FeatureCollection' || node.type==='GeometryCollection') {
      const children=node.type==='FeatureCollection'?node.features:node.geometries;
      if (!Array.isArray(children)) throw new Error(label+' is missing its collection array.');
      for (const [index,child] of children.entries()) queue.push([child,label+'/'+(index+1),depth+1]);
      continue;
    }
    if (!['Polygon','MultiPolygon'].includes(node.type)) continue;
    const polygons=node.type==='Polygon'?[node.coordinates]:node.coordinates;
    if (!Array.isArray(polygons) || !polygons.length) throw new Error(label+' is missing its polygon coordinates.');
    for (const [pIndex,polygon] of polygons.entries()) {
      if (!Array.isArray(polygon) || !polygon.length) throw new Error(label+' contains a polygon without rings.');
      for (const [index,ring] of polygon.entries()) {
        if (++count>5000) throw new Error('Use up to 5,000 polygon rings.');
        const exterior=index===0;
        const findings=ringFindings(ring,exterior);
        if (findings.length) bad++;
        rows.push([label,pIndex+1,index+1,exterior?'Exterior':'Hole',ring?.length??'—',findings.join(' · ')||'Basic checks passed']);
      }
    }
  }
  if (!count) throw new Error('The file needs at least one Polygon or MultiPolygon.');
  const columns=['Geometry','Polygon','Ring','Role','Positions','Finding'];
  return {
    summary:count+(count===1?' polygon ring · ':' polygon rings · ')+bad+' to review',
    note:'Checks coordinate ranges, closure, repeated positions, and winding. Antimeridian crossings need a separate geometry review.',
    columns,rows,artifact:{extension:'csv',body:csv([columns,...rows]),type:'text/csv;charset=utf-8'}
  };
}
export const app={
  slug:'geojson-ring-check',title:'GeoJSON Ring Check',theme:'green',layout:'wide',action:'Check polygon rings',
  description:'Review GeoJSON polygon rings for invalid positions, open paths, and incorrect winding before a map handoff.',
  fields:[{id:'source',label:'GeoJSON geometry',kind:'area',rows:9,file:'.geojson,.json'}],
  sample:{source:'{"type":"Polygon","coordinates":[[[0,0],[4,0],[4,4],[0,4],[0,0]],[[1,1],[2,1],[2,2],[1,2],[1,1]]]}'},
  solve
};
