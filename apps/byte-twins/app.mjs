export async function solve({ files }) {
  if (!Array.isArray(files) || files.length < 2 || files.length > 120) throw new Error('Select between 2 and 120 files.');
  if (files.reduce((bytes, file) => bytes + file.size, 0) > 200 * 1024 * 1024) throw new Error('Use a batch totaling no more than 200 MiB.');
  const sizes = new Map();
  for (const file of files) {
    if (!sizes.has(file.size)) sizes.set(file.size, []);
    sizes.get(file.size).push(file);
  }
  const duplicates = [];
  for (const [size, group] of sizes) {
    if (group.length < 2) continue;
    const hashes = new Map();
    for (const file of group) {
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      const key = Array.from(new Uint8Array(digest), part => part.toString(16).padStart(2, '0')).join('');
      if (!hashes.has(key)) hashes.set(key, []);
      hashes.get(key).push(file.name);
    }
    for (const [digest, copies] of hashes) if (copies.length > 1) duplicates.push({ digest, copies, size });
  }
  const duplicateCount = duplicates.reduce((total, entry) => total + entry.copies.length, 0);
  return {
    summary: duplicateCount + ' files in ' + duplicates.length + ' identical ' + (duplicates.length === 1 ? 'group' : 'groups') + '.',
    note: 'Files are compared by size and SHA-256. Review the groups before removing any copies.',
    columns: ['Group', 'Filename', 'Bytes', 'SHA-256'],
    rows: duplicates.flatMap(({ digest, copies, size }, i) => copies.map(name => [i + 1, name, size, digest]))
  };
}
export const app = {
  slug: 'byte-twins', title: 'Byte Twins', theme: 'green', action: 'Compare files',
  description: 'Find exact duplicate files by content, even when their filenames differ.',
  fields: [{ id: 'files', label: 'Files to compare', kind: 'files', wide: true, help: 'Select 2 to 120 files totaling up to 200 MiB.' }],
  sample: { files: [['draft.txt', 'Draft for review'], ['other-name.txt', 'Draft for review'], ['other.txt', 'Other note draft']] },
  solve
};
