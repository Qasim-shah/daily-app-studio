const utf8 = new TextDecoder('utf-8', { fatal: true });
const cp437 = [...'ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ '];

export async function solve({ archive }) {
  if (archive.length !== 1) throw new Error('Choose one ZIP archive.');
  const file = archive[0];
  const tailOffset = Math.max(0, file.size - 65_557);
  const tail = new DataView(await file.slice(tailOffset).arrayBuffer());
  let end = tail.byteLength - 22;

  for (; end >= 0; end--) {
    if (tail.getUint32(end, true) === 0x06054b50 &&
        end + 22 + tail.getUint16(end + 20, true) === tail.byteLength) break;
  }
  if (end < 0) throw new Error('Could not find a complete ZIP directory.');
  const entries = tail.getUint16(end + 10, true);
  if (tail.getUint16(end + 4, true) || tail.getUint16(end + 6, true) ||
      tail.getUint16(end + 8, true) !== entries) {
    throw new Error('Choose a ZIP stored in a single file.');
  }
  const length = tail.getUint32(end + 12, true);
  const offset = tail.getUint32(end + 16, true);
  if (entries > 5000 || length > 16 * 1024 * 1024) {
    throw new Error('Use a standard ZIP with at most 5,000 entries and a directory up to 16 MiB.');
  }
  if (offset + length > tailOffset + end) throw new Error('The ZIP directory points past the archive.');

  const directory = await file.slice(offset, offset + length).arrayBuffer();
  const view = new DataView(directory);
  let position = 0;
  let total = 0;
  const rows = [];
  for (let i = 0; i < entries; i++) {
    if (position + 46 > length || view.getUint32(position, true) !== 0x02014b50) {
      throw new Error('Entry ' + (i + 1) + ' has an incomplete ZIP directory header.');
    }
    const flags = view.getUint16(position + 8, true);
    const compressed = view.getUint32(position + 20, true);
    const expanded = view.getUint32(position + 24, true);
    const nameLength = view.getUint16(position + 28, true);
    const next = position + 46 + nameLength + view.getUint16(position + 30, true) +
      view.getUint16(position + 32, true);
    if (!nameLength || next > length) throw new Error('Entry ' + (i + 1) + ' has an invalid name or extra field.');
    if (compressed === 0xffffffff || expanded === 0xffffffff) {
      throw new Error('This ZIP uses extended ZIP64 entry sizes.');
    }
    const nameBytes = new Uint8Array(directory, position + 46, nameLength);
    let name;
    try {
      name = flags & 0x800 ? utf8.decode(nameBytes) :
        Array.from(nameBytes, byte => byte < 128 ? String.fromCharCode(byte) : cp437[byte - 128]).join('');
    } catch {
      throw new Error('Entry ' + (i + 1) + ' declares an invalid UTF-8 filename.');
    }
    total += expanded;
    rows.push([name, name.endsWith('/') ? 'Folder' : 'File', expanded, compressed, flags & 1 ? 'Yes' : 'No']);
    position = next;
  }
  if (position !== length) throw new Error('The ZIP directory contains unsupported extra records.');
  return {
    summary: entries + (entries === 1 ? ' entry' : ' entries') + ' · ' + total.toLocaleString('en-US') + ' expanded bytes',
    note: 'Sizes and encryption flags come from the ZIP directory. File contents stay packed.',
    columns: ['Path', 'Type', 'Expanded bytes', 'Packed bytes', 'Encrypted'],
    rows
  };
}

export const app = {
  slug: 'zip-directory', title: 'Archive Directory', theme: 'ink', action: 'List archive entries',
  description: 'Inspect the paths and sizes inside a ZIP archive and download a CSV inventory. The archive stays on this device.',
  fields: [{ id: 'archive', label: 'ZIP archive', kind: 'files', types: '.zip,application/zip', wide: true,
    help: 'Select one standard ZIP file with up to 5,000 directory entries.' }],
  sample: { archive: [['sample.zip', { base64: 'UEsDBBQAAAAIAGAUjl3HroR8FwAAABUAAAAKAAAAcmVhZG1lLnR4dHPJL8/LyU9MUSjJSFXISMxLyU9L0wMAUEsDBBQAAAAIAGAUjl0AAAAAAgAAAAAAAAAGAAAAbm90ZXMvAwBQSwMEFAAACAgAYBSOXfuVw+QPAAAADQAAAA8AAABub3Rlcy9jYWbDqS50eHRzzkhNzlbISUxKzSnWAwBQSwECFAMUAAAACABgFI5dx66EfBcAAAAVAAAACgAAAAAAAAAAAAAAgAEAAAAAcmVhZG1lLnR4dFBLAQIUAxQAAAAIAGAUjl0AAAAAAgAAAAAAAAAGAAAAAAAAAAAAEAD9QT8AAABub3Rlcy9QSwECFAMUAAAICABgFI5d+5XD5A8AAAANAAAADwAAAAAAAAAAAAAAgAFlAAAAbm90ZXMvY2Fmw6kudHh0UEsFBgAAAAADAAMAqQAAAKEAAAAAAA==', type: 'application/zip' }]] },
  solve
};
