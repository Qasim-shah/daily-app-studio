// Keep the last successful result intact so undo can restore it, including
// the current reading day, tree expansion or selected word.
export function trackResult(form, inputs, example, run, summary, detail) {
  const update = document.createElement('button');
  update.type = 'button';
  update.hidden = true;
  update.className = 'primary refresh-result';
  update.textContent = run.textContent;
  update.addEventListener('click', () => run.click());
  const row = document.createElement('div');
  row.className = 'actions';
  row.hidden = true;
  row.append(update);
  summary.after(row);
  let snapshot;
  function sync() {
    if (!snapshot) return;
    const changed = [];
    for (const [key, input] of inputs) {
      if (input.value !== snapshot.values[key]) {
        changed.push(input.labels?.[0]?.firstChild?.textContent?.trim() || key);
      }
    }
    const stale = changed.length > 0;
    const output = detail.parentElement;
    const actions = output.querySelector('.ds-result-actions');
    const warning = output.querySelector('.ds-warning');
    if (warning) warning.hidden = true;
    if (actions) actions.hidden = stale;
    detail.hidden = stale;
    for (const button of detail.querySelectorAll('.download')) button.disabled = stale;
    row.hidden = update.hidden = !stale;
    const text = stale
      ? changed.join(', ') + ' changed. Recalculate before viewing or exporting results.'
      : snapshot.summary;
    if (summary.textContent !== text) summary.textContent = text;
  }
  function edited() {
    sync();
    // The shared toolbar also reacts to form changes.
    queueMicrotask(sync);
  }
  form.addEventListener('input', edited);
  form.addEventListener('change', edited);
  example.addEventListener('click', edited);
  form.addEventListener('submit', () => {
    if (run.disabled) return;
    snapshot = undefined;
    row.hidden = update.hidden = true;
    detail.hidden = false;
  }, true);
  return values => {
    snapshot = { values, summary: summary.textContent };
    sync();
  };
}
