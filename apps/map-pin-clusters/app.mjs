import { columnIndex, table } from './common.mjs';

const rad = Math.PI / 180;
export function distance(a, b) {
  const latitude = Math.sin((b.lat - a.lat) * rad / 2);
  const longitude = Math.sin((b.lon - a.lon) * rad / 2);
  const part = latitude ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * longitude ** 2;
  return 12742017.6 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, part))));
}

export function solve({ source, radius }) {
  const cutoff = Number(radius);
  if (!radius.trim() || !Number.isFinite(cutoff) || cutoff < 1 || cutoff > 100000) {
    throw new Error('Enter a grouping radius between 1 and 100,000 meters.');
  }
  const data = table(source, 'The map points');
  const columns = ['ID', 'Latitude', 'Longitude'].map(name => columnIndex(data.columns, name));
  if (!data.rows.length || data.rows.length > 1200) throw new Error('Use 1 to 1,200 map points.');
  const seen = new Set();
  const points = data.rows.map((row,index) => {
    const [id,a,b] = columns.map(column => row[column].trim());
    const lat = Number(a), lon = Number(b);
    if (!id || seen.has(id) || !a || !b || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      throw new Error('Check the unique ID and coordinates on record ' + (index + 2) + '.');
    }
    seen.add(id);
    return {id,lat,lon};
  });
  const parent = points.map((_, index) => index);
  function root(index) {
    while (parent[index] !== index) {
      parent[index] = parent[parent[index]];
      index = parent[index];
    }
    return index;
  }
  for (let a = 0; a < points.length; a++) for (let b = a + 1; b < points.length; b++) {
    if (distance(points[a], points[b]) <= cutoff) parent[root(b)] = root(a);
  }
  const groups = new Map();
  for (const [index, point] of points.entries()) {
    const owner = root(index);
    if (!groups.has(owner)) groups.set(owner, []);
    groups.get(owner).push(point);
  }
  let clusters = 0, singles = 0;
  const rows = [];
  for (const members of groups.values()) {
    if (members.length === 1) singles++;
    else clusters++;
    const label = members.length === 1 ? 'Standalone' : 'Group ' + clusters;
    for (const {id,lat,lon} of members) rows.push([label,id,lat,lon,members.length]);
  }
  return {
    summary: clusters + (clusters === 1 ? ' proximity group · ' : ' proximity groups · ') + singles + (singles === 1 ? ' standalone point' : ' standalone points'),
    note: 'A chain of nearby points can form one group. Each link in the chain is within your radius.',
    columns: ['Group','Point','Latitude','Longitude','Group size'], rows
  };
}
export const app = {
  slug: 'map-pin-clusters', title: 'Map Pin Clusters', theme: 'green', layout: 'wide', action: 'Group nearby points',
  description: 'Group nearby map pins by distance to identify candidate duplicates or areas for a shared visit.',
  fields: [
    {id:'source', label:'Map point CSV', kind:'area', rows:8, file:'.csv', help:'Use ID, Latitude and Longitude columns in decimal degrees.'},
    {id:'radius', label:'Grouping radius (meters)', initial:'25'}
  ],
  sample:{source:'ID,Latitude,Longitude\nGate,0,0\nEntry,0,0.0001\nDock,0,0.00022\nAnnex,0,0.01',radius:'15'},
  solve
};
