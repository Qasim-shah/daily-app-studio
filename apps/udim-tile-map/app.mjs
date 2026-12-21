import { columnIndex, table } from './common.mjs';

export function solve({ source, required }) {
  const expected = required.split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
  if (!expected.length || expected.length > 12 || new Set(expected).size !== expected.length) {
    throw new Error('List one to twelve different required channels, separated by commas.');
  }
  const input = table(source,'The texture CSV');
  const fields = ['Set','Channel','Filename'].map(name => columnIndex(input.columns,name));
  if (!input.rows.length || input.rows.length > 1500) throw new Error('Enter 1 to 1,500 texture records.');
  const tiles = new Map(), errors = [];
  for (const [index,row] of input.rows.entries()) {
    const [name,rawChannel,file] = fields.map(column => row[column].trim());
    const channel = rawChannel.toLowerCase();
    const match = file.match(/[._-](1\d{3})(?=\.[A-Za-z0-9]+$)/);
    const tile = Number(match?.[1]);
    if (!name || !channel || !match || tile < 1001) {
      errors.push([name,'—','—','—',file,'Record ' + (index + 2) + ' needs a set, channel and tile suffix']);
      continue;
    }
    const key = JSON.stringify([name,tile]);
    if (!tiles.has(key)) tiles.set(key,{name,tile,channels:new Map()});
    const channels = tiles.get(key).channels;
    channels.set(channel,[...(channels.get(channel) ?? []),file]);
  }
  let flagged = errors.length;
  const rows = [...tiles.values()].sort((a,b) => a.name.localeCompare(b.name) || a.tile-b.tile).map(({name,tile,channels}) => {
    const absent = expected.filter(channel => !channels.has(channel));
    const repeat = [...channels].filter(([,files]) => files.length > 1).map(([channel]) => channel);
    const issues=[];
    if (absent.length) issues.push('Missing ' + absent.join(', '));
    if (repeat.length) issues.push('Multiple ' + repeat.join(', '));
    if (issues.length) flagged++;
    const offset=tile-1001;
    return [name,tile,offset%10,Math.floor(offset/10),[...channels.keys()].sort().join(', '),issues.join(' · ') || 'Complete'];
  });
  return {
    summary: rows.length + (rows.length === 1 ? ' tile · ' : ' tiles · ') + flagged + ' to review',
    note: 'Tiles are checked separately within each material set. The audit lists channels from filenames you supplied.',
    columns: ['Texture set','Tile','U','V','Channels or file','Finding'], rows: [...rows,...errors]
  };
}
export const app = {
  slug: 'udim-tile-map', title: 'UDIM Tile Map', theme: 'ink', layout: 'wide', action: 'Review texture tiles',
  description: 'Check UDIM texture filenames and find missing or duplicated material channels for each tile.',
  fields: [
    {id:'source',label:'Texture inventory CSV',kind:'area',rows:8,file:'.csv',help:'Use Set, Channel and Filename. Place the UDIM number before the extension.'},
    {id:'required',label:'Required channels',initial:'basecolor,normal'}
  ],
  sample:{source:'Set,Channel,Filename\nWall,basecolor,wall_color.1001.png\nWall,normal,wall_normal.1001.png\nWall,basecolor,wall_color.1012.png',required:'basecolor,normal'},
  solve
};
