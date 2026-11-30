function readable(text) {
  return text.replace(/\\([nN,;\\])/g, (_, char) => /n/i.test(char) ? '\n' : char);
}

export function solve({ input }) {
  if (!input.trim()) throw new Error('Paste vCard text or select a .vcf file.');
  const lines = input.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  let contact = null;
  let cards = 0;
  const byEmail = new Map();
  for (const line of lines) {
    if (/^BEGIN:VCARD\s*$/i.test(line)) {
      if (contact) throw new Error('A vCard starts before the previous record ends.');
      contact = { name: '', emails: new Set() };
    } else if (/^END:VCARD\s*$/i.test(line)) {
      if (!contact) throw new Error('Found END:VCARD without a matching beginning.');
      cards++;
      for (const email of contact.emails) {
        if (!byEmail.has(email)) byEmail.set(email, []);
        byEmail.get(email).push([cards, contact.name]);
      }
      contact = null;
    } else if (contact) {
      const property = line.match(/^(?:[\w-]+\.)?(FN|EMAIL)(?=[:;])/i);
      if (!property) continue;
      let border = property[0].length;
      let quoted = false;
      for (; border < line.length; border++) {
        if (line[border] === '"') quoted = !quoted;
        else if (!quoted && line[border] === ':') break;
      }
      if (border === line.length) throw new Error('A contact has an unreadable name or email field.');
      const value = readable(line.slice(border + 1).trim());
      if (property[1].toUpperCase() === 'FN') contact.name = value;
      else {
        const email = value.replace(/^mailto:/i, '').toLowerCase();
        if (/^[^@\s]+@[^@\s]+$/.test(email)) contact.emails.add(email);
      }
    }
  }
  if (contact || !cards) throw new Error('Enter complete cards with BEGIN:VCARD and END:VCARD.');
  const rows = [];
  let groups = 0;
  for (const [email, copies] of byEmail) {
    if (copies.length < 2) continue;
    groups++;
    for (const [id, name] of copies) rows.push([email, id, name || 'Unnamed contact']);
  }
  return {
    summary: groups + ' repeated ' + (groups === 1 ? 'address' : 'addresses') + ' across ' + cards + ' ' + (cards === 1 ? 'card' : 'cards') + '.',
    note: 'Matches are grouped by case-insensitive email. The export lists card positions for manual review.',
    columns: ['Shared email', 'Card position', 'Display name'], rows
  };
}
export const app = {
  slug: 'card-match', title: 'Card Match', theme: 'berry', action: 'Find shared emails',
  description: 'Find contact cards that share an email address and review them before importing an address book.',
  fields: [{ id: 'input', label: 'vCard file', kind: 'area', file: '.vcf,.vcard,.txt', rows: 10 }],
  sample: { input: 'BEGIN:VCARD\nVERSION:4.0\nFN:Casey Avery\nEMAIL:casey@example.test\nEND:VCARD\nBEGIN:VCARD\nVERSION:4.0\nFN:C. Avery\nitem1.EMAIL;TYPE=work:CASEY@example.test\nEND:VCARD\nBEGIN:VCARD\nVERSION:4.0\nFN:Casey Avery\nEMAIL:avery@example.test\nEND:VCARD' },
  solve
};
