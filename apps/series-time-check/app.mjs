const day = 86_400_000;
const formatOptions = {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
  hourCycle: 'h23', timeZoneName: 'longOffset'
};

function formatter(zone) {
  try {
    if (!zone.trim()) throw new Error();
    return new Intl.DateTimeFormat('en-GB', { ...formatOptions, timeZone: zone.trim() });
  } catch {
    throw new Error('Enter a valid time zone such as America/New_York or Europe/London.');
  }
}

function parts(format, timestamp) {
  return Object.fromEntries(format.formatToParts(timestamp).map(({ type, value }) => [type, value]));
}

function wallTime(part) {
  return Date.UTC(+part.year, +part.month - 1, +part.day, +part.hour, +part.minute, +part.second);
}

function matchingInstants(wall, format) {
  const offsets = new Set([-day, 0, day].map(delta => {
    const instant = wall + delta;
    return wallTime(parts(format, instant)) - instant;
  }));
  return [...offsets].map(offset => wall - offset)
    .filter(instant => wallTime(parts(format, instant)) === wall)
    .sort((a, b) => a - b);
}

export function solve({ start, time, weeks, source, target, fold }) {
  if (!/^(?:19|20|21)\d\d-\d{2}-\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error('Choose a start date from 1900 to 2199 and enter a local time.');
  }
  const first = Date.parse(start + 'T' + time + ':00Z');
  if (!Number.isFinite(first) || new Date(first).toISOString().slice(0, 16) !== start + 'T' + time) {
    throw new Error('Choose a valid date and time.');
  }
  const count = Number(weeks);
  if (!Number.isInteger(count) || count < 1 || count > 104) throw new Error('Enter 1 to 104 weekly occurrences.');
  const from = formatter(source);
  const to = formatter(target);

  let adjustments = 0;
  let shifts = 0;
  let lastTarget;
  const rows = [];
  for (let index = 0; index < count; index++) {
    const wall = first + index * 7 * day;
    const date = new Date(wall).toISOString().slice(0, 10);
    const matches = matchingInstants(wall, from);
    if (!matches.length) {
      rows.push([date, time, '—', '—', '—', 'Source time skipped by a clock change', '—']);
      adjustments++;
      continue;
    }
    const instant = fold === 'late' ? matches.at(-1) : matches[0];
    const origin = parts(from, instant);
    const destination = parts(to, instant);
    const targetClock = destination.hour + ':' + destination.minute;
    const difference = wallTime(destination) - wallTime(origin);
    let detail = 'Scheduled';
    if (matches.length > 1) {
      detail = fold === 'late' ? 'Repeated source time, later occurrence' : 'Repeated source time, earlier occurrence';
      adjustments++;
    }
    if (lastTarget !== undefined && difference !== lastTarget) {
      shifts++;
      detail = (detail === 'Scheduled' ? '' : detail + ' · ') + 'Time difference changed';
    }
    lastTarget = difference;
    rows.push([date, time + ' ' + origin.timeZoneName,
      destination.year + '-' + destination.month + '-' + destination.day,
      targetClock, destination.timeZoneName, detail, new Date(instant).toISOString()]);
  }
  return {
    summary: count + (count === 1 ? ' occurrence' : ' occurrences') + ' · ' + shifts +
      (shifts === 1 ? ' change' : ' changes') + ' in the time difference' +
      (adjustments ? ' · ' + adjustments + (adjustments===1?' source clock exception':' source clock exceptions') : ''),
    note: from.resolvedOptions().timeZone + ' → ' + to.resolvedOptions().timeZone +
      '. Times use the time-zone rules available in this browser.',
    columns: ['Source date', 'Source time', 'Destination date', 'Destination time', 'Destination offset', 'Finding', 'Start in UTC'],
    rows
  };
}

export const app = {
  slug: 'series-time-check', title: 'Series Time Check', theme: 'earth', layout: 'wide', action: 'Preview series',
  description: 'Check how a weekly meeting appears in a second time zone when local clocks change.',
  fields: [
    { id: 'start', label: 'First date', kind: 'date' },
    { id: 'time', label: 'Source time', kind: 'time' },
    { id: 'source', label: 'Source time zone', help: 'Use an IANA name such as America/New_York.' },
    { id: 'target', label: 'Destination time zone', help: 'Use an IANA name such as Europe/London.' },
    { id: 'weeks', label: 'Number of occurrences', kind: 'number', initial: '8' },
    { id: 'fold', label: 'When the source clock repeats a time', initial: 'early',
      options: [['early', 'Use the earlier occurrence'], ['late', 'Use the later occurrence']] }
  ],
  sample: { start: '2026-10-19', time: '09:00', source: 'America/New_York', target: 'Europe/London', weeks: '4', fold: 'early' },
  solve
};
