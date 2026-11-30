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
    if (/^[\t\r\n]|^\s*[=+\-@]/.test(text)) text = "'" + text;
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
