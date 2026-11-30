export function solve({ roster, legs, courts }) {
  const names = roster.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const phases = Number(legs);
  const venues = Number(courts);
  if (names.length < 2 || names.length > 40 || new Set(names.map(name => name.toLowerCase())).size !== names.length) throw new Error('Enter 2 to 40 unique participants.');
  if (![1, 2].includes(phases) || !Number.isInteger(venues) || venues < 1 || venues > 20) throw new Error('Choose one or two meetings per pair and 1 to 20 courts.');
  const wheel = names.slice();
  if (wheel.length % 2) wheel.push(null);
  const rounds = [];
  for (let round = 0; round < wheel.length - 1; round++) {
    const matches = [];
    let bye = null;
    for (let i = 0; i < wheel.length / 2; i++) {
      const a = wheel[i], b = wheel[wheel.length - i - 1];
      if (a === null || b === null) bye = a ?? b;
      else matches.push(i === 0 && round % 2 ? [b, a] : [a, b]);
    }
    rounds.push({ matches, bye });
    wheel.splice(1, 0, wheel.pop());
  }
  const rows = [];
  let games = 0;
  for (let phase = 0; phase < phases; phase++) {
    for (const [index, { matches, bye }] of rounds.entries()) {
      const round = phase * rounds.length + index + 1;
      matches.forEach(([a, b], i) => rows.push([round, Math.floor(i / venues) + 1, i % venues + 1, phase ? b : a, phase ? a : b]));
      games += matches.length;
      if (bye) rows.push([round, '', '', bye, 'Bye']);
    }
  }
  return {
    summary: games + ' matches across ' + (rounds.length * phases) + ' rounds.',
    note: 'Play a round’s numbered slots in order. Each participant plays at most once per round.',
    columns: ['Round', 'Slot', 'Court', 'Side A', 'Side B'], rows
  };
}

export const app = {
  slug: 'round-robin', title: 'Round Robin', theme: 'blue', action: 'Generate rounds',
  description: 'Schedule a club tournament in rounds with court slots and byes for odd rosters.',
  fields: [
    { id: 'roster', label: 'Participants', kind: 'area', help: 'One team or player name per line.' },
    { id: 'legs', label: 'Meetings per pair', initial: '1', options: [['1', 'Once'], ['2', 'Twice with sides reversed']] },
    { id: 'courts', label: 'Available courts', kind: 'number', initial: '2' }
  ],
  sample: { roster: 'Maple\nPine\nAspen\nBirch\nCedar', legs: '1', courts: '2' },
  solve
};
