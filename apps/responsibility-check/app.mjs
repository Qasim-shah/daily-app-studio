import { columnIndex, table } from './common.mjs';

export function solve({ source }) {
  const data = table(source,'The responsibility CSV');
  const fields = ['Deliverable','Person','Role'].map(name => columnIndex(data.columns,name));
  if (!data.rows.length || data.rows.length > 1000) throw new Error('Enter 1 to 1,000 role assignments.');
  const items = new Map();
  for (const [index, row] of data.rows.entries()) {
    const [deliverable, person, role] = fields.map(column => row[column].trim());
    if (!deliverable || !person || !/^(?:R|A|C|I|RA|AR)$/.test(role)) {
      throw new Error('Provide a deliverable, person, and role (R, A, C, I, or RA) on record ' + (index + 2) + '.');
    }
    if (!items.has(deliverable)) items.set(deliverable,new Map());
    const assignees = items.get(deliverable);
    if (!assignees.has(person)) assignees.set(person,{roles:new Set(), repeated:false});
    const entry = assignees.get(person);
    for (const code of role) {
      if (entry.roles.has(code)) entry.repeated = true;
      entry.roles.add(code);
    }
  }
  let issues = 0;
  const rows = [...items].map(([deliverable, people]) => {
    const forRole = role => [...people].filter(([, entry]) => entry.roles.has(role)).map(([name]) => name);
    const responsible = forRole('R');
    const accountable = forRole('A');
    const repeated = [...people].filter(([, entry]) => entry.repeated).map(([name]) => name);
    const findings = [];
    if (!responsible.length) findings.push('No responsible person');
    if (!accountable.length) findings.push('No accountable person');
    if (accountable.length > 1) findings.push('Multiple accountable people');
    if (repeated.length) findings.push('Duplicate assignment: ' + repeated.join(', '));
    if (findings.length) issues++;
    return [deliverable,responsible.join(', '),accountable.join(', '),forRole('C').join(', '),forRole('I').join(', '),findings.join(' · ') || 'Complete'];
  });
  return {
    summary: items.size + (items.size === 1 ? ' deliverable · ' : ' deliverables · ') + issues + ' to review',
    note: 'Each deliverable needs at least one responsible person and one accountable person. One person may fill both roles.',
    columns: ['Deliverable','Responsible','Accountable','Consulted','Informed','Finding'],
    rows
  };
}

export const app = {
  slug: 'responsibility-check', title: 'Responsibility Check', theme: 'earth', layout: 'wide', action: 'Check assignments',
  description: 'Review a RACI responsibility matrix for missing owners, overlapping accountability, and repeated assignments.',
  fields: [{ id:'source', label:'Role assignments CSV', kind:'area', rows:8, file:'.csv',
    help:'Use Deliverable, Person, and Role columns. R means responsible, A accountable, C consulted, and I informed.' }],
  sample: { source: 'Deliverable,Person,Role\nLaunch checklist,Sam,RA\nLaunch checklist,Jo,C\nQA approval,Mina,R\nStore copy,Jo,A\nStore copy,Sam,A\nStore copy,Noah,R' },
  solve
};
