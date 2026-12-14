const exif = [69, 120, 105, 102, 0, 0];
const MiB = 1024 * 1024;

function gpsDirectory(payload) {
  const tiff = new DataView(payload.buffer, payload.byteOffset + 6, payload.byteLength - 6);
  if (tiff.byteLength < 8) throw new Error('Incomplete TIFF header');
  const order = tiff.getUint16(0);
  if (order !== 0x4949 && order !== 0x4d4d) throw new Error('Invalid TIFF byte order');
  const little = order === 0x4949;
  if (tiff.getUint16(2, little) !== 42) throw new Error('Invalid TIFF marker');
  const root = tiff.getUint32(4, little);

  function entryCount(offset) {
    if (offset < 8 || offset + 2 > tiff.byteLength) throw new Error('Invalid directory offset');
    const count = tiff.getUint16(offset, little);
    if (offset + 2 + count * 12 + 4 > tiff.byteLength) throw new Error('Incomplete directory entries');
    return count;
  }
  const count = entryCount(root);
  for (let i = 0; i < count; i++) {
    const position = root + 2 + i * 12;
    if (tiff.getUint16(position, little) !== 0x8825) continue;
    const offset = tiff.getUint32(position + 8, little);
    if (tiff.getUint16(position + 2, little) !== 4 || tiff.getUint32(position + 4, little) !== 1 ||
        offset < root + 2 + count * 12 + 4) throw new Error('Invalid GPS directory pointer');
    entryCount(offset);
    return true;
  }
  return false;
}

export function inspectHeader(buffer) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  let hasExif = false, hasGps = false, malformed = false;
  let offset = 2;

  function result(condition) {
    return [
      hasExif ? 'Present' : condition ? 'Unknown' : 'No EXIF found',
      hasGps ? 'GPS directory present' : condition || malformed ? 'Unknown' : 'No GPS directory found',
      condition || (malformed ? 'Malformed EXIF section' : 'Header checked')
    ];
  }
  if (bytes.length < 4 || view.getUint16(0) !== 0xffd8) return result('JPEG signature missing');

  while (offset < bytes.length) {
    if (bytes[offset] !== 0xff) return result('Invalid JPEG marker');
    while (offset < bytes.length && bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xd9) return result('JPEG ended before an image scan');
    if (!marker || marker === 0xd8 || marker >= 0xd0 && marker <= 0xd7 || offset + 2 > bytes.length) {
      return result('Invalid or incomplete JPEG marker');
    }
    if (marker === 0x01) continue;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) return result('Incomplete JPEG segment');
    if (marker === 0xda) return length >= 6 ? result() : result('Invalid JPEG scan header');
    if (marker === 0xe1 && length >= 8 &&
        exif.every((byte, index) => bytes[offset + 2 + index] === byte)) {
      hasExif = true;
      try {
        hasGps = gpsDirectory(bytes.subarray(offset + 2, offset + length)) || hasGps;
      } catch {
        malformed = true;
      }
    }
    offset += length;
  }
  return result('JPEG scan header missing');
}

export async function solve({ photos }) {
  if (!photos.length || photos.length > 20) throw new Error('Choose 1 to 20 JPEG files.');
  if (photos.some(file => file.size > 24 * MiB) || photos.reduce((sum, file) => sum + file.size, 0) > 80 * MiB) {
    throw new Error('Choose files up to 24 MiB each and 80 MiB combined.');
  }
  const rows = [];
  for (const photo of photos) rows.push([photo.name, ...inspectHeader(await photo.arrayBuffer())]);
  const gps = rows.filter(row => row[2] === 'GPS directory present').length;
  const unknown = rows.filter(row => row[3] !== 'Header checked').length;
  return {
    summary: rows.length + (rows.length === 1 ? ' JPEG · ' : ' JPEGs · ') + gps + ' with a GPS directory · ' +
      unknown + ' with header issues',
    note: 'This checks EXIF headers before the first JPEG image scan. The report omits coordinate values. Other metadata formats and image contents are outside this check.',
    columns: ['Photo', 'EXIF in header', 'GPS in EXIF', 'Header check'],
    rows
  };
}

export const app = {
  slug: 'image-metadata-audit', title: 'Image Metadata Audit', theme: 'plum', layout: 'wide', action: 'Audit photo headers',
  description: 'Check chosen JPEGs for EXIF and a GPS directory before you share them. The files stay on this device.',
  fields: [{ id: 'photos', label: 'JPEG photos', kind: 'files', wide: true, types: '.jpg,.jpeg,image/jpeg',
    help: 'Select up to 20 JPEGs. The audit checks headers and leaves the photos intact.' }],
  sample: { photos: [
    ['sample-with-gps.jpg', { base64: '/9j/4QA0RXhpZgAASUkqAAgAAAABACWIBAABAAAAGgAAAAAAAAABAAAAAQAEAAAAAgMAAAAAAAD/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAACKADAAQAAAABAAAACAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgACAAIAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A+U6KKK/fD+dz/9k=', type: 'image/jpeg' }],
    ['sample-plain.jpg', { base64: '/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAACKADAAQAAAABAAAACAAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgACAAIAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A+U6KKK/fD+dz/9k=', type: 'image/jpeg' }]
  ] },
  solve
};
