function meshIndex(value,count) {
  const vertex=value.split('/')[0];
  if (!/^-?[1-9]\d*$/.test(vertex)) return -1;
  const index=Number(vertex);
  return index>0?index-1:count+index;
}

export function solve({ source }) {
  if (!source.trim()) throw new Error('Paste an OBJ model or open a file.');
  const vertices=[];
  const used=new Set();
  let triangles=0,quads=0,complex=0,bad=0,total=0;
  const rows=[];
  const lines=source.replace(/\\\r?\n/g,' ').split(/\r\n|\r|\n/);
  if (lines.length>40_000) throw new Error('Choose an OBJ with up to 40,000 lines.');
  for (const [index,raw] of lines.entries()) {
    const info=raw.split('#')[0].trim();
    if (!info) continue;
    const [kind,...parts]=info.split(/\s+/);
    if (kind==='v') {
      const point=parts.slice(0,3).map(Number);
      const valid=point.length===3 && point.every(value=>Number.isFinite(value)&&Math.abs(value)<=1e15);
      vertices.push(valid?point:null);
      if (!valid) {
        bad++;
        rows.push(['Line '+(index+1),'Invalid vertex']);
      }
    } else if (kind==='f') {
      total++;
      const indices=parts.map(part=>meshIndex(part,vertices.length));
      if (indices.length<3 || indices.some(i=>i<0 || !vertices[i]) || new Set(indices).size!==indices.length) {
        bad++;
        rows.push(['Line '+(index+1),'Face has an invalid or repeated vertex reference']);
        continue;
      }
      if (indices.length===3) triangles++;
      else if (indices.length===4) quads++;
      else complex++;
      for (const i of indices) used.add(i);
    }
  }
  if (!vertices.length || !total) throw new Error('Use a polygonal OBJ with vertex and face records.');
  const bounds=[['Vertices',vertices.length],['Faces',total],['Triangles',triangles],['Quads',quads],['Other polygons',complex],
    ['Vertices outside valid faces',vertices.length-used.size]];
  if (used.size) {
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for (const index of used) for (const [axis,value] of vertices[index].entries()) {
      min[axis]=Math.min(min[axis],value);
      max[axis]=Math.max(max[axis],value);
    }
    for (const [i,axis] of ['X','Y','Z'].entries()) {
      bounds.push([axis+' span',Number((max[i]-min[i]).toPrecision(10))]);
      bounds.push([axis+' min to max',min[i]+' to '+max[i]]);
    }
  }
  return {
    summary:vertices.length+' vertices · '+total+(total===1?' face · ':' faces · ')+bad+(bad===1?' finding':' findings'),
    note:'Bounds describe vertices referenced by valid polygon faces, in the OBJ file’s coordinate units.',
    columns:['Measure','Value'],
    rows:[...bounds,...rows]
  };
}
export const app={
  slug:'obj-mesh-inventory',title:'OBJ Mesh Inventory',theme:'ink',layout:'wide',action:'Inspect model geometry',
  description:'Review the polygon counts, referenced bounds and invalid face indexes in a text OBJ model.',
  fields:[{id:'source',label:'OBJ model text',kind:'area',rows:10,file:'.obj'}],
  sample:{source:'o sample-panel\nv 0 0 0\nv 3 0 0\nv 3 2 0\nv 0 2 0\nv 100 100 100\nf 1 2 3 4\nf -5 -4 -3\nf 1 2 9'},
  solve
};
