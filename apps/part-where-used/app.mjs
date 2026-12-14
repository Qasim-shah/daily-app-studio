import { table, columnIndex } from './common.mjs';

export function solve({ bills, target }) {
  target = target.trim();
  if (!target) throw new Error('Enter the part or assembly to look up.');
  const data = table(bills, 'The bill of materials');
  const assemblyColumn = columnIndex(data.columns, 'Assembly');
  const componentColumn = columnIndex(data.columns, 'Component');
  const countColumn = columnIndex(data.columns, 'Quantity');
  if (!data.rows.length || data.rows.length > 500) throw new Error('Provide 1 to 500 bill of materials rows.');
  const parents = new Map();
  const childCounts = new Map();

  for (const [index, cells] of data.rows.entries()) {
    const assembly = cells[assemblyColumn].trim();
    const part = cells[componentColumn].trim();
    const quantity = cells[countColumn].trim();
    if (!assembly || !part || assembly.length > 100 || part.length > 100 || !/^[1-9]\d{0,5}$/.test(quantity)) {
      throw new Error('Use short part identifiers and a whole quantity from 1 to 999,999 on record ' + (index + 2) + '.');
    }
    if (!parents.has(part)) parents.set(part, []);
    parents.get(part).push({ assembly, units: BigInt(quantity) });
    childCounts.set(assembly, (childCounts.get(assembly) ?? 0) + 1);
    if (!childCounts.has(part)) childCounts.set(part, 0);
  }

  if (!childCounts.has(target)) throw new Error('The requested part is missing from the bill of materials.');
  const queue = [...childCounts].filter(([, count]) => count === 0).map(([part]) => part);
  const results = new Map([[target, { total: 1n, nearest: 0, direct: 0n }]]);
  for (let index = 0; index < queue.length; index++) {
    const part = queue[index];
    const record = results.get(part);
    for (const { assembly, units } of parents.get(part) ?? []) {
      const remaining = childCounts.get(assembly) - 1;
      childCounts.set(assembly, remaining);
      if (!remaining) queue.push(assembly);
      if (!record) continue;
      const parent = results.get(assembly) ?? { total: 0n, nearest: Infinity, direct: 0n };
      parent.total += record.total * units;
      parent.nearest = Math.min(parent.nearest, record.nearest + 1);
      if (part === target) parent.direct += units;
      results.set(assembly, parent);
    }
  }
  if (queue.length !== childCounts.size) {
    const involved = [...childCounts].find(([, count]) => count > 0)[0];
    throw new Error('A circular assembly dependency prevents this rollup. Check the chain around ' + involved + '.');
  }
  results.delete(target);
  const rows = [...results].sort(([a, left], [b, right]) => left.nearest - right.nearest || a.localeCompare(b))
    .map(([assembly, result]) => [assembly, result.nearest, String(result.direct), String(result.total)]);
  return {
    summary: target + ' is used by ' + rows.length + (rows.length === 1 ? ' assembly' : ' assemblies'),
    note: 'Totals show units of the requested part per one finished assembly. Duplicate component lines contribute their quantities separately.',
    columns: ['Assembly', 'Nearest level', 'Direct units', 'Total units per assembly'],
    rows
  };
}

export const app = {
  slug: 'part-where-used', title: 'Part Where Used', theme: 'ink', layout: 'wide', action: 'Trace part usage',
  description: 'Find every assembly affected by a component change and roll up the number used along nested assembly paths.',
  fields: [
    { id: 'target', label: 'Part identifier', help: 'Use the exact name from the component list.' },
    { id: 'bills', label: 'Bill of materials CSV', kind: 'area', file: '.csv', rows: 7,
      help: 'Include Assembly, Component, and Quantity columns. Use one row per assembly–component line.' }
  ],
  sample: { target: 'Bearing', bills: 'Assembly,Component,Quantity\nWheel,Bearing,2\nCart,Wheel,4\nCart,Bearing,1\nKit,Cart,3' },
  solve
};
