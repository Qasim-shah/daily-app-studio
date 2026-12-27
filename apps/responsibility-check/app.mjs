import { columnIndex, table } from './common.mjs';

export function solve({ source, report }) {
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
  const workloads = new Map();
  for (const people of items.values()) {
    for (const [person, entry] of people) {
      if (!workloads.has(person)) workloads.set(person, { total: 0, R: 0, A: 0, C: 0, I: 0, duplicates: 0 });
      const load = workloads.get(person);
      load.total++;
      for (const role of entry.roles) load[role]++;
      if (entry.repeated) load.duplicates++;
    }
  }
  const plan = {
    facts: [['People', workloads.size], ['Deliverables', items.size], ['Needs review', issues]],
    gauge: [(items.size - issues) + ' of ' + items.size + ' deliverables complete', items.size - issues, items.size],
    advice: 'Switch to Assignments by person to see who owns multiple deliverables. Combined roles count once in the total.'
  };
  if (report === 'detail') return {
    plan, summary: workloads.size + (workloads.size === 1 ? ' person across ' : ' people across ') + items.size + (items.size === 1 ? ' deliverable' : ' deliverables'),
    note: 'Repeated roles count once. The last column counts deliverables with a duplicate assignment for that person.',
    columns: ['Person','Deliverables','Responsible','Accountable','Consulted','Informed','With duplicates'],
    rows: [...workloads].sort((a,b) => b[1].total - a[1].total).map(([name,w]) =>
      [name, w.total, w.R, w.A, w.C, w.I, w.duplicates])
  };
  return {
    plan,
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
    help:'Use Deliverable, Person, and Role columns. R means responsible, A accountable, C consulted, and I informed.' },
    { id: 'report', label: 'Report', wide: true, initial: 'standard',
      options: [['standard', 'Deliverables'], ['detail', 'Assignments by person']] }
  ],
  sample: { source: 'Deliverable,Person,Role\nLaunch checklist,Sam,RA\nLaunch checklist,Jo,C\nQA approval,Mina,R\nStore copy,Jo,A\nStore copy,Sam,A\nStore copy,Noah,R' },
  solve
};
