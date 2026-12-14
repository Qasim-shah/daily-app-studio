export function csvRows(input, delimiter = ',') {
  if (delimiter.length !== 1) throw new Error('Choose a single-character delimiter.');
  const content = input.replace(/^\uFEFF/, '');
  if (!content.length) throw new Error('Enter delimited text with a header row.');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  let closed = false;
  function pushField() {
    row.push(field);
    field = '';
    closed = false;
  }
  function pushRow() {
    pushField();
    rows.push(row);
    row = [];
  }
  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    if (quoted) {
      if (ch !== '"') field += ch;
      else if (content[i + 1] === '"') {
        field += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (ch === delimiter) pushField();
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && content[i + 1] === '\n') i++;
      pushRow();
      if (rows.length > 5001) throw new Error('Use up to 5,000 data rows.');
    } else if (ch === '"' && !field && !closed) quoted = true;
    else if (closed || ch === '"') throw new Error('Invalid quoting in record ' + (rows.length + 1) + '.');
    else field += ch;
  }
  if (quoted) throw new Error('Unclosed quoted field in record ' + (rows.length + 1) + '.');
  if (row.length || field || closed) pushRow();
  if (rows.length > 5001) throw new Error('Use up to 5,000 data rows.');
  if (!rows.length) throw new Error('Enter delimited text with a header row.');
  if (rows.some(cells => cells.length > 100)) throw new Error('Use up to 100 columns.');
  return rows;
}

export function csv(rows) {
  return rows.map(row => row.map(value => {
    let text = String(value ?? '');
    if (/^[\t\r\n]|^\s*[=+\-@]/.test(text) && !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }).join(',')).join('\r\n') + '\r\n';
}

export function json(input, label) {
  try {
    return JSON.parse(input);
  } catch {
    throw new Error(label + ' is not valid JSON.');
  }
}

export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function pointer(parts) {
  return '/' + parts.map(part => part.replace(/~/g, '~0').replace(/\//g, '~1')).join('/');
}

export function table(input, label = 'The CSV') {
  const [columns, ...rows] = csvRows(input);
  if (columns.some(name => !name.trim()) || new Set(columns).size !== columns.length) {
    throw new Error(label + ' needs unique, nonempty column names.');
  }
  const invalid = rows.findIndex(row => row.length !== columns.length);
  if (invalid !== -1) throw new Error(label + ' record ' + (invalid + 2) + ' does not match its header width.');
  return { columns, rows };
}

export function columnIndex(columns, name) {
  if (!columns.includes(name)) throw new Error('Column not found: ' + (name || '(blank)') + '.');
  return columns.indexOf(name);
}

const rasterTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
export async function openRaster(file) {
  if (!rasterTypes.has(file.type) || file.size > 12*1024*1024 || file.size < 1) {
    throw new Error('Choose PNG, JPEG or WebP files up to 12 MiB each.');
  }
  let image;
  try { image = await createImageBitmap(file); }
  catch { throw new Error('Could not decode ' + file.name + '.'); }
  if (image.width * image.height > 25_000_000) {
    image.close();
    throw new Error('Use images up to 25 million pixels.');
  }
  return image;
}

export async function bitmapBlob(canvas, type='image/png', quality) {
  return new Promise((resolve,reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== type) reject(new Error('The browser could not encode the selected image format.'));
    else resolve(blob);
  },type,quality));
}

export function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[char]));
}
