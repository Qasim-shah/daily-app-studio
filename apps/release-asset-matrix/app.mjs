import { columnIndex, table } from './common.mjs';

function assetMatch(pattern, name) {
  const parts = pattern.split('*');
  if (parts.length === 1) return pattern === name;
  const [prefix,suffix] = parts;
  return name.length >= prefix.length + suffix.length && name.startsWith(prefix) && name.endsWith(suffix);
}

export function solve({ matrix, files, version }) {
  if (!files.length || files.length > 100) throw new Error('Choose 1 to 100 candidate files.');
  const data = table(matrix,'The target matrix');
  const a = columnIndex(data.columns,'Target');
  const b = columnIndex(data.columns,'Filename');
  const token = version.trim();
  if (!data.rows.length || data.rows.length > 100) throw new Error('Enter 1 to 100 release targets.');
  if (/[\r\n/\\]/.test(token) || token.length > 80) throw new Error('Use a short version string without a file path.');
  const seen = new Set();
  const targets = data.rows.map((row,index) => {
    const target = row[a].trim();
    const pattern = row[b].trim();
    if (!target || seen.has(target) || !pattern || pattern === '*' || /[\\/]/.test(pattern) || pattern.split('*').length > 2) {
      throw new Error('Check target name and filename pattern on record ' + (index + 2) + '. Use at most one asterisk.');
    }
    seen.add(target);
    return { target, pattern };
  });
  const assigned = files.map(file => targets.filter(({ pattern }) => assetMatch(pattern,file.name)).map(({ target }) => target));
  let ready = 0;
  const rows = targets.map(({ target, pattern }) => {
    const matches = files.filter((file,index) => assigned[index].includes(target));
    const misplaced = matches.some(file => token && !file.name.includes(token));
    const overlaps = assigned.some(names => names.length > 1 && names.includes(target));
    const finding = !matches.length ? 'Missing' : matches.length > 1 ? 'Multiple files match' :
      overlaps ? 'Matches other targets' : misplaced ? 'Version text missing' : 'Ready';
    if (finding === 'Ready') ready++;
    return [target,pattern,matches.map(file => file.name).join(' · '),finding];
  });
  for (const [index, file] of files.entries()) {
    if (!assigned[index].length) rows.push(['Extra','—',file.name,'No target']);
  }
  const extra = assigned.filter(names => !names.length).length;
  return {
    summary: ready + ' of ' + targets.length + ' targets ready · ' + extra + (extra === 1 ? ' extra file' : ' extra files'),
    note: 'Checks filenames against the release matrix. An asterisk matches any span of the filename.',
    columns: ['Target','Expected filename','Matching assets','Finding'],
    rows
  };
}

export const app = {
  slug: 'release-asset-matrix', title: 'Release Asset Matrix', theme: 'plum', layout: 'wide', action: 'Check release assets',
  description: 'Compare release filenames against the platforms and artifact names expected for a handoff.',
  fields: [
    { id:'matrix', label:'Target matrix CSV', kind:'area', rows:6, file:'.csv',
      help:'Include Target and Filename columns. A filename may contain one wildcard asterisk.' },
    { id:'files', label:'Release files', kind:'files', wide:true, help:'The check uses filenames only.' },
    { id:'version', label:'Required version text (optional)', help:'Example: 1.8.0.' }
  ],
  sample: {
    matrix:'Target,Filename\nmacOS ARM,desk-*-mac-arm.zip\nLinux ARM,desk-*-linux-arm.tgz\nWindows,desk-*-win.msi',
    files:[['desk-1.8.0-mac-arm.zip','demo asset'],['desk-1.7.0-win.msi','demo asset'],['notes.txt','demo asset']],
    version:'1.8.0'
  },
  solve
};
