// Keep the key decisions visible even when the full table needs horizontal scrolling.
export function showPlan(parent, { facts, gauge, advice }) {
  const list = document.createElement('dl');
  list.className = 'study-facts';
  for (const [label, value] of facts) {
    const group = document.createElement('div');
    const term = document.createElement('dt');
    const description = document.createElement('dd');
    term.textContent = label;
    description.textContent = value;
    group.append(term, description);
    list.append(group);
  }
  parent.append(list);
  if (gauge) {
    const [label, value, max] = gauge;
    const track = document.createElement('div');
    track.className = 'study-track';
    const caption = document.createElement('span');
    caption.textContent = label;
    const progress = document.createElement('progress');
    progress.max = max;
    progress.value = value;
    progress.setAttribute('aria-label', label);
    track.append(caption, progress);
    parent.append(track);
  }
  const note = document.createElement('p');
  note.className = 'study-advice';
  note.textContent = advice;
  parent.append(note);
}

// Keep table semantics when narrow layouts display each record vertically.
export function labelRecords(table) {
  table.classList.add('study-records');
  table.setAttribute('role', 'table');
  const headers = Array.from(table.tHead.rows[0].cells, cell => cell.textContent);
  for (const section of [table.tHead, table.tBodies[0]]) {
    section.setAttribute('role', 'rowgroup');
    for (const row of section.rows) {
      row.setAttribute('role', 'row');
      for (const cell of row.cells) {
        cell.setAttribute('role', section === table.tHead ? 'columnheader' : 'cell');
        cell.dataset.label = headers[cell.cellIndex];
      }
    }
  }
}
